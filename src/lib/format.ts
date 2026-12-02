/**
 * Formato de precios. ÚNICO sitio donde se decide cómo se escribe un precio.
 * Se usa en la carta; la cuenta usa formatCents() (src/lib/cuenta/money.ts) con el mismo formato.
 * Los precios no se traducen: se muestran igual en las tres cartas ("8,50 €"), como en la carta física.
 */
export function formatPrice(n: number): string {
  return `${n.toFixed(2).replace('.', ',')} €`;
}

