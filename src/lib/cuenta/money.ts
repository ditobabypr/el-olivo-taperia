/**
 * Dinero en CÉNTIMOS ENTEROS. Ninguna operación de la cuenta usa decimales.
 */

/** Euros (como están en src/data/menu.ts: 8.5) → céntimos (850). */
export function toCents(euros: number): number {
  return Math.round(euros * 100);
}

/** 850 → "8,50 €". Mismo formato que formatPrice() de la carta. */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, '0')} €`;
}

/** Puntos básicos → "33,33 %" (10000 = 100 %). */
export function formatBp(bp: number): string {
  const s = (bp / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');
  return `${s} %`;
}

/**
 * Reparte `total` céntimos según `weights` (enteros ≥ 0) sin perder ni inventar un céntimo.
 * Método del mayor resto: cada parte recibe floor(total·w/W) y los céntimos sobrantes van, de uno en uno,
 * a las partes con mayor resto; si empatan, a la que aparece antes (orden de los participantes).
 * Resultado determinista y Σ resultado === total siempre.
 */
export function splitCents(total: number, weights: number[]): number[] {
  const W = weights.reduce((a, b) => a + b, 0);
  if (!Number.isInteger(total) || total < 0) throw new Error('splitCents: total debe ser un entero ≥ 0');
  if (weights.some((w) => !Number.isInteger(w) || w < 0) || W <= 0) throw new Error('splitCents: pesos no válidos');
  const base = weights.map((w) => Math.floor((total * w) / W));
  const rem = weights.map((w, i) => ({ i, r: (total * w) % W }));
  let left = total - base.reduce((a, b) => a + b, 0);
  rem.sort((a, b) => b.r - a.r || a.i - b.i);
  for (let k = 0; left > 0; k++, left--) base[rem[k].i]++;
  return base;
}

/** Reparto igual de 100 % (10000 pb) entre n personas: 3 → [3334, 3333, 3333]. */
export function equalBp(n: number): number[] {
  return n > 0 ? splitCents(10000, Array(n).fill(1)) : [];
}

/** "33,5" | "33.5" | "33" → 3350 pb. Devuelve null si no es un porcentaje válido (0–100, máx. 2 decimales). */
export function parsePercent(input: string): number | null {
  const s = input.trim().replace(',', '.').replace('%', '').trim();
  if (s === '') return 0;
  if (!/^\d{1,3}(\.\d{0,2})?$/.test(s)) return null;
  const bp = Math.round(Number(s) * 100);
  return bp >= 0 && bp <= 10000 ? bp : null;
}
