/**
 * Catálogo para la cuenta, generado al compilar desde src/data/menu.ts (única fuente de precios).
 * Clave de cada producto: id del plato, o "id:half" / "id:full" si tiene ½ ración y ración.
 * Las mismas claves usa Dish.astro en los botones [+] / [−].
 */
import { dishes, type Dish, type Lang } from '../../data/menu';
import type { Catalog } from './calc.ts';
import { toCents } from './money.ts';

export interface DishOption { key: string; label?: string; price: number | null } // price en euros

/** Opciones apuntables de un plato (una, o ½ ración + ración). */
export function dishOptions(dish: Dish, labels: { half: string; full: string }): DishOption[] {
  const p = dish.pricing;
  if (p.type === 'single') return [{ key: dish.id, price: p.price }];
  if (p.type === 'sizes') return [
    { key: `${dish.id}:half`, label: labels.half, price: p.half },
    { key: `${dish.id}:full`, label: labels.full, price: p.full },
  ];
  return [{ key: dish.id, price: null }];
}

export function buildCatalog(lang: Lang, labels: { half: string; full: string }): Catalog {
  const out: Catalog = {};
  for (const d of dishes) {
    if (d.selectable === false) continue;
    for (const o of dishOptions(d, labels)) {
      out[o.key] = { name: d.translations[lang].name, ...(o.label ? { label: o.label } : {}), price: o.price === null ? null : toCents(o.price) };
    }
  }
  return out;
}
