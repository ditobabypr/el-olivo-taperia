/**
 * Persistencia de la cuenta en localStorage, separada del catálogo.
 * Formato: { v: STORAGE_VERSION, session }. Si cambia la estructura:
 *   1. sube STORAGE_VERSION,
 *   2. añade en `migrations` la función que convierte la versión anterior en la nueva.
 * Datos corruptos o de una versión futura se descartan sin romper la carta.
 * Solo se guardan claves de platos y cantidades, nunca precios: los precios salen siempre de la carta vigente.
 */
import {
  ALL, COLORS, MAX_QTY, cleanName, mergeLines, normalizeSplit, validateSplit,
  type Line, type Person, type Session, type Split,
} from './model.ts';

export const STORAGE_KEY = 'elolivo:cuenta';
export const STORAGE_VERSION = 1;

/** migrations[n] convierte datos de la versión n a la n + 1. */
const migrations: Record<number, (data: unknown) => unknown> = {};

export interface StoreLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadStatus = 'empty' | 'ok' | 'migrated' | 'corrupt' | 'future';

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64;
const isTime = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;

function readSplit(x: unknown): Split | null {
  if (!isObj(x)) return null;
  if (x.type === 'all') return { type: 'all' };
  if (x.type === 'equal' && Array.isArray(x.people) && x.people.every(isStr)) return { type: 'equal', people: [...x.people] as string[] };
  if (x.type === 'custom' && Array.isArray(x.shares)) {
    const shares = x.shares.filter((y): y is { person: string; bp: number } => isObj(y) && isStr(y.person) && Number.isInteger(y.bp));
    if (shares.length === x.shares.length) return { type: 'custom', shares: shares.map((y) => ({ person: y.person, bp: y.bp })) };
  }
  return null;
}

/**
 * Reconstruye una sesión a partir de datos desconocidos, campo a campo.
 * Lo que no se puede salvar se descarta (líneas raras, platos que ya no están en la carta…);
 * un reparto que ya no es válido deja el plato "sin asignar" en lugar de inventar a quién pertenece.
 */
export function sanitizeSession(x: unknown, knownKeys?: Set<string>): Session | null {
  if (!isObj(x) || !isStr(x.id) || (x.mode !== 'solo' && x.mode !== 'group')) return null;
  const mode = x.mode;

  const people: Person[] = [];
  const ids = new Set<string>();
  for (const p of Array.isArray(x.people) ? x.people : []) {
    if (!isObj(p) || !isStr(p.id) || ids.has(p.id) || typeof p.name !== 'string') continue;
    const name = cleanName(p.name);
    if (!name) continue;
    ids.add(p.id);
    people.push({ id: p.id, name, color: Number.isInteger(p.color) && (p.color as number) >= 0 ? (p.color as number) % COLORS : people.length % COLORS });
  }

  const s: Session = {
    id: x.id, mode, name: mode === 'group' && typeof x.name === 'string' ? cleanName(x.name) : '',
    people: mode === 'group' ? people : [], lines: [],
    target: ALL,
    createdAt: isTime(x.createdAt) ? x.createdAt : Date.now(),
    updatedAt: isTime(x.updatedAt) ? x.updatedAt : Date.now(),
  };
  if (mode === 'group' && typeof x.target === 'string' && ids.has(x.target)) s.target = x.target;

  const lineIds = new Set<string>();
  for (const l of Array.isArray(x.lines) ? x.lines : []) {
    if (!isObj(l) || !isStr(l.id) || lineIds.has(l.id) || !isStr(l.key)) continue;
    if (knownKeys && !knownKeys.has(l.key)) continue;
    const qty = typeof l.qty === 'number' && Number.isFinite(l.qty) ? Math.min(MAX_QTY, Math.floor(l.qty)) : 0;
    if (qty <= 0) continue;
    let split = readSplit(l.split) ?? { type: 'equal', people: [] };
    if (mode === 'solo') split = { type: 'all' };
    else if (validateSplit(s, split)) split = { type: 'equal', people: [] };
    else split = normalizeSplit(split, s);
    lineIds.add(l.id);
    s.lines.push({ id: l.id, key: l.key, qty, split } satisfies Line);
  }
  mergeLines(s);
  return s;
}

export function parseStored(raw: string | null, knownKeys?: Set<string>): { session: Session | null; status: LoadStatus } {
  if (raw === null || raw === '') return { session: null, status: 'empty' };
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { session: null, status: 'corrupt' }; }
  if (!isObj(data) || !Number.isInteger(data.v)) return { session: null, status: 'corrupt' };
  let v = data.v as number;
  if (v > STORAGE_VERSION) return { session: null, status: 'future' };
  let payload: unknown = data;
  const from = v;
  try {
    while (v < STORAGE_VERSION) {
      const m = migrations[v];
      if (!m) return { session: null, status: 'corrupt' };
      payload = m(payload);
      v++;
    }
  } catch { return { session: null, status: 'corrupt' }; }
  const session = isObj(payload) ? sanitizeSession(payload.session, knownKeys) : null;
  if (!session) return { session: null, status: 'corrupt' };
  return { session, status: from < STORAGE_VERSION ? 'migrated' : 'ok' };
}

export function serialize(s: Session): string {
  return JSON.stringify({ v: STORAGE_VERSION, session: s });
}

/** Lee la sesión guardada. Si está dañada o es de una versión incompatible, la borra. */
export function loadSession(store: StoreLike | null, knownKeys?: Set<string>) {
  let raw: string | null = null;
  try { raw = store?.getItem(STORAGE_KEY) ?? null; } catch { /* almacenamiento bloqueado: se trabaja en memoria */ }
  const res = parseStored(raw, knownKeys);
  if (res.status === 'corrupt' || res.status === 'future') clearSession(store);
  return res;
}

export function saveSession(store: StoreLike | null, s: Session): boolean {
  try { store?.setItem(STORAGE_KEY, serialize(s)); return !!store; } catch { return false; } // cuota llena o modo privado
}

export function clearSession(store: StoreLike | null): void {
  try { store?.removeItem(STORAGE_KEY); } catch { /* nada que hacer */ }
}

/** Navegador: localStorage si está disponible (puede lanzar en modo privado o con cookies bloqueadas). */
export function browserStore(): StoreLike | null {
  try {
    const ls = globalThis.localStorage;
    const probe = '__elolivo__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch { return null; }
}
