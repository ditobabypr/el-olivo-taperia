/**
 * Modelo de la cuenta (individual o de grupo). Sin DOM, sin precios, sin almacenamiento:
 *  - Session  → la cuenta abierta en este teléfono.
 *  - Person   → participante (id único; el nombre solo se muestra).
 *  - Line     → un plato apuntado: clave de la carta + nº de UNIDADES + cómo se reparte.
 *  - Split    → reparto de esa línea entre personas (independiente de la cantidad).
 * Los precios NO se guardan aquí: se leen siempre del catálogo (src/data/menu.ts).
 */
import { equalBp, splitCents } from './money.ts';

export type Mode = 'solo' | 'group';

export interface Person { id: string; name: string; color: number }

export type Split =
  | { type: 'all' }                                          // todo el grupo (incluye a quien se añada después)
  | { type: 'equal'; people: string[] }                      // a partes iguales entre estas personas ([] = sin asignar)
  | { type: 'custom'; shares: { person: string; bp: number }[] }; // manual, en puntos básicos: Σ bp = 10000 (100 %)

export interface Line { id: string; key: string; qty: number; split: Split }

/** A quién se apunta un plato al pulsar [+] en la carta: 'all' o el id de una persona. */
export type Target = string;
export const ALL = 'all';

export interface Session {
  id: string;
  mode: Mode;
  name: string;      // nombre del grupo ('' en modo individual)
  people: Person[];
  lines: Line[];
  target: Target;
  createdAt: number;
  updatedAt: number;
}

export const MAX_QTY = 99;
export const MAX_PEOPLE = 20;
export const MAX_NAME = 30;
export const COLORS = 8;

export function newId(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createSession(mode: Mode, now = Date.now()): Session {
  return { id: newId(), mode, name: '', people: [], lines: [], target: ALL, createdAt: now, updatedAt: now };
}

export const cleanName = (name: string) => name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

/* ───────────── participantes ───────────── */

export function addPerson(s: Session, name: string): Person | null {
  const n = cleanName(name);
  if (!n || s.people.length >= MAX_PEOPLE) return null;
  const used = new Set(s.people.map((p) => p.color));
  const color = [...Array(COLORS).keys()].find((c) => !used.has(c)) ?? s.people.length % COLORS;
  const p: Person = { id: newId(), name: n, color };
  s.people.push(p);
  return p;
}

export function renamePerson(s: Session, id: string, name: string): boolean {
  const p = s.people.find((x) => x.id === id);
  const n = cleanName(name);
  if (!p || !n) return false;
  p.name = n;
  return true;
}

/** Qué perdería una persona al eliminarla (para el mensaje de confirmación). */
export function personUsage(s: Session, id: string): { solo: number; shared: number } {
  let solo = 0, shared = 0;
  for (const l of s.lines) {
    const ids = splitPeople(s, l.split);
    if (!ids.includes(id)) continue;
    if (ids.length === 1) solo++; else shared++;
  }
  return { solo, shared };
}

/**
 * Elimina a una persona sin dejar referencias colgando:
 *  - repartos iguales → se reparte entre el resto (si no queda nadie, el plato queda "sin asignar");
 *  - repartos manuales → los porcentajes del resto se reescalan para seguir sumando 100 %;
 *  - "todo el grupo" no cambia (ya no la incluye).
 */
export function removePerson(s: Session, id: string): void {
  s.people = s.people.filter((p) => p.id !== id);
  for (const l of s.lines) {
    if (l.split.type === 'equal') l.split = { type: 'equal', people: l.split.people.filter((p) => p !== id) };
    else if (l.split.type === 'custom') {
      const rest = l.split.shares.filter((x) => x.person !== id);
      l.split = rescale(rest);
    }
  }
  if (s.target === id) s.target = ALL;
  mergeLines(s);
}

function rescale(shares: { person: string; bp: number }[]): Split {
  if (shares.length === 0) return { type: 'equal', people: [] };
  const sum = shares.reduce((a, x) => a + x.bp, 0);
  if (sum <= 0) return { type: 'equal', people: shares.map((x) => x.person) };
  const bps = splitCents(10000, shares.map((x) => x.bp));
  return normalizeSplit({ type: 'custom', shares: shares.map((x, i) => ({ person: x.person, bp: bps[i] })) }, null);
}

/* ───────────── repartos ───────────── */

/** Ids de las personas que pagan una línea, en el orden del grupo. */
export function splitPeople(s: Session, split: Split): string[] {
  if (split.type === 'all') return s.people.map((p) => p.id);
  const ids = new Set(split.type === 'equal' ? split.people : split.shares.map((x) => x.person));
  return s.people.filter((p) => ids.has(p.id)).map((p) => p.id);
}

/** Pesos (pb) por persona de una línea; [] si está sin asignar. Orden = orden del grupo. */
export function splitWeights(s: Session, split: Split): { person: string; bp: number }[] {
  if (split.type === 'custom') {
    const order = new Map(s.people.map((p, i) => [p.id, i]));
    return split.shares.filter((x) => order.has(x.person) && x.bp > 0).sort((a, b) => order.get(a.person)! - order.get(b.person)!);
  }
  const ids = splitPeople(s, split);
  const bps = equalBp(ids.length);
  return ids.map((person, i) => ({ person, bp: bps[i] }));
}

export type SplitError = 'empty' | 'unknown-person' | 'duplicate' | 'bad-bp' | 'not-100';

/** Valida un reparto contra el grupo actual. null = válido. */
export function validateSplit(s: Session, split: Split): SplitError | null {
  if (split.type === 'all') return s.people.length ? null : 'empty';
  const known = new Set(s.people.map((p) => p.id));
  const ids = split.type === 'equal' ? split.people : split.shares.map((x) => x.person);
  if (ids.length === 0) return 'empty';
  if (ids.some((id) => !known.has(id))) return 'unknown-person';
  if (new Set(ids).size !== ids.length) return 'duplicate';
  if (split.type === 'custom') {
    if (split.shares.some((x) => !Number.isInteger(x.bp) || x.bp < 0 || x.bp > 10000)) return 'bad-bp';
    if (split.shares.reduce((a, x) => a + x.bp, 0) !== 10000) return 'not-100';
  }
  return null;
}

/** Forma canónica: orden del grupo, sin participaciones de 0 %, manual de una sola persona → individual. */
export function normalizeSplit(split: Split, s: Session | null): Split {
  const order = s ? new Map(s.people.map((p, i) => [p.id, i])) : null;
  const byOrder = (a: string, b: string) => (order ? order.get(a)! - order.get(b)! : 0);
  if (split.type === 'equal') return { type: 'equal', people: [...new Set(split.people)].sort(byOrder) };
  if (split.type === 'custom') {
    const shares = split.shares.filter((x) => x.bp > 0).sort((a, b) => byOrder(a.person, b.person));
    if (shares.length === 1) return { type: 'equal', people: [shares[0].person] };
    return { type: 'custom', shares };
  }
  return split;
}

export function splitSig(split: Split): string {
  if (split.type === 'all') return 'all';
  if (split.type === 'equal') return `eq:${split.people.join(',')}`;
  return `cu:${split.shares.map((x) => `${x.person}=${x.bp}`).join(',')}`;
}

export function targetSplit(target: Target): Split {
  return target === ALL ? { type: 'all' } : { type: 'equal', people: [target] };
}

/* ───────────── líneas ───────────── */

function findLine(s: Session, key: string, target: Target): Line | undefined {
  if (s.mode === 'solo') return s.lines.find((l) => l.key === key);
  const sig = splitSig(targetSplit(target));
  return s.lines.find((l) => l.key === key && splitSig(l.split) === sig);
}

/** Unidades de un plato apuntadas para el destino actual (lo que muestra el contador de la carta). */
export function qtyFor(s: Session, key: string, target: Target = s.target): number {
  return findLine(s, key, target)?.qty ?? 0;
}

/** [+] en la carta. Devuelve la línea afectada. */
export function addUnit(s: Session, key: string, target: Target = s.target): Line | null {
  if (s.mode === 'group' && target !== ALL && !s.people.some((p) => p.id === target)) return null;
  const line = findLine(s, key, target);
  if (line) { line.qty = Math.min(MAX_QTY, line.qty + 1); return line; }
  const created: Line = { id: newId(), key, qty: 1, split: s.mode === 'solo' ? { type: 'all' } : targetSplit(target) };
  s.lines.push(created);
  return created;
}

/** [−] en la carta. */
export function removeUnit(s: Session, key: string, target: Target = s.target): Line | null {
  const line = findLine(s, key, target);
  if (!line) return null;
  setQty(s, line.id, line.qty - 1);
  return line;
}

export function setQty(s: Session, lineId: string, qty: number): void {
  const line = s.lines.find((l) => l.id === lineId);
  if (!line) return;
  if (!Number.isFinite(qty) || qty <= 0) s.lines = s.lines.filter((l) => l.id !== lineId);
  else line.qty = Math.min(MAX_QTY, Math.floor(qty));
}

export function removeLine(s: Session, lineId: string): void {
  s.lines = s.lines.filter((l) => l.id !== lineId);
}

/** Cambia el reparto de una línea. Rechaza repartos inválidos (personas inexistentes, % que no suman 100…). */
export function setSplit(s: Session, lineId: string, split: Split): SplitError | null {
  const line = s.lines.find((l) => l.id === lineId);
  if (!line) return 'unknown-person';
  const err = validateSplit(s, split);
  if (err) return err;
  line.split = normalizeSplit(split, s);
  mergeLines(s);
  return null;
}

/** Une líneas del mismo plato con el mismo reparto (p. ej. tras reasignar o eliminar a alguien). */
export function mergeLines(s: Session): void {
  const seen = new Map<string, Line>();
  const out: Line[] = [];
  for (const l of s.lines) {
    const k = s.mode === 'solo' ? l.key : `${l.key}|${splitSig(l.split)}`;
    const prev = seen.get(k);
    if (prev) prev.qty = Math.min(MAX_QTY, prev.qty + l.qty);
    else { seen.set(k, l); out.push(l); }
  }
  s.lines = out;
}

/** Convierte una selección individual en cuenta de grupo: lo apuntado pasa a "todo el grupo". */
export function toGroup(s: Session): void {
  s.mode = 'group';
  s.target = ALL;
  for (const l of s.lines) l.split = { type: 'all' };
  mergeLines(s);
}

export const unitCount = (s: Session) => s.lines.reduce((a, l) => a + l.qty, 0);
