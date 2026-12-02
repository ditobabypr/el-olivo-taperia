/**
 * Cálculo de la cuenta. Funciones puras: (sesión, catálogo) → importes en céntimos.
 * Cada plato cuenta UNA vez en el total; su importe (precio × unidades) se reparte con splitCents,
 * así la suma de lo que paga cada persona + lo que está sin asignar === total, al céntimo.
 */
import { splitCents } from './money.ts';
import { splitWeights, type Line, type Person, type Session } from './model.ts';

export interface CatalogItem { name: string; label?: string; price: number | null } // price en céntimos; null = "Consultar"
export type Catalog = Record<string, CatalogItem>;

export interface ShareResult { person: string; bp: number; amount: number | null }
export interface LineResult {
  line: Line;
  item: CatalogItem;
  unit: number | null;          // precio unitario (céntimos)
  amount: number | null;        // unit × qty
  shares: ShareResult[];        // [] = sin asignar
  everyone: boolean;            // reparto "todo el grupo"
}
export interface PersonItem { line: LineResult; bp: number; amount: number | null; alone: boolean }
export interface PersonResult { person: Person; total: number; consult: number; items: PersonItem[] }

export interface Bill {
  mode: Session['mode'];
  lines: LineResult[];
  people: PersonResult[];
  total: number;                // suma de todos los platos con precio
  units: number;
  consultUnits: number;         // unidades con precio "Consultar" (no suman)
  unassigned: number;           // importe de platos sin asignar
  unassignedLines: LineResult[];
  average: number | null;       // media por persona (orientativa, redondeada)
}

export function computeBill(s: Session, catalog: Catalog): Bill {
  const people = new Map<string, PersonResult>(s.people.map((p) => [p.id, { person: p, total: 0, consult: 0, items: [] }]));
  const lines: LineResult[] = [];
  const unassignedLines: LineResult[] = [];
  let total = 0, units = 0, consultUnits = 0, unassigned = 0;

  for (const line of s.lines) {
    const item = catalog[line.key];
    if (!item) continue; // plato que ya no existe en la carta (el almacenamiento lo limpia al cargar)
    const unit = item.price;
    const amount = unit === null ? null : unit * line.qty;
    units += line.qty;
    if (amount === null) consultUnits += line.qty; else total += amount;

    const weights = s.mode === 'group' ? splitWeights(s, line.split) : [];
    const parts = amount !== null && weights.length ? splitCents(amount, weights.map((w) => w.bp)) : null;
    const shares: ShareResult[] = weights.map((w, i) => ({ person: w.person, bp: w.bp, amount: parts ? parts[i] : null }));
    const r: LineResult = { line, item, unit, amount, shares, everyone: line.split.type === 'all' };
    lines.push(r);

    if (s.mode !== 'group') continue;
    if (!shares.length) { unassignedLines.push(r); unassigned += amount ?? 0; continue; }
    for (const sh of shares) {
      const p = people.get(sh.person)!;
      p.items.push({ line: r, bp: sh.bp, amount: sh.amount, alone: shares.length === 1 });
      if (sh.amount === null) p.consult += line.qty; else p.total += sh.amount;
    }
  }

  const n = s.people.length;
  return {
    mode: s.mode, lines, people: [...people.values()], total, units, consultUnits, unassigned, unassignedLines,
    average: s.mode === 'group' && n > 0 ? Math.round(total / n) : null,
  };
}

/** Comprobación de integridad: Σ personas + sin asignar === total. */
export function isBalanced(b: Bill): boolean {
  if (b.mode === 'solo') return b.lines.reduce((a, l) => a + (l.amount ?? 0), 0) === b.total;
  return b.people.reduce((a, p) => a + p.total, 0) + b.unassigned === b.total;
}
