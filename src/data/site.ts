/**
 * Contenido del sitio. Cambia aquí textos, datos y enlaces: los componentes solo pintan.
 * Lo que está vacío ('' o []) NO se muestra en la web: rellénalo cuando tengas el dato real.
 */
import type { Foto } from './fotos';

export const site = {
  name: 'El Olivo Tapería',
  short: 'El Olivo',
  city: 'Nerja · Málaga',
  title: 'El Olivo Tapería | Tapas en Nerja',
  description:
    'El Olivo Tapería en Nerja. Tapas, cocina mediterránea y una experiencia gastronómica para compartir. Consulta nuestra carta y visítanos.',
  address: { street: 'C. Fray Junípero Serra', postal: '29780', city: 'Nerja', region: 'Málaga', country: 'ES' },
  phone: '640 57 14 56',
  phoneHref: 'tel:+34640571456',
  /** Reservas por WhatsApp: abre el chat con este mensaje ya escrito. Número sin espacios ni "+", con prefijo 34. */
  whatsappHref: `https://wa.me/34640571456?text=${encodeURIComponent('¡Hola! Me gustaría reservar una mesa en El Olivo.')}`,
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=El+Olivo+Taper%C3%ADa+Calle+Fray+Jun%C3%ADpero+Serra+Nerja',
  /** Mapa incrustado (solo se carga si el visitante pulsa "Ver el mapa"). */
  mapsEmbed: 'https://www.google.com/maps?q=El+Olivo+Taper%C3%ADa,+C.+Fray+Jun%C3%ADpero+Serra,+29780+Nerja&output=embed',
  /** Ficha de Google con las opiniones. Sustituir por el enlace directo de la ficha cuando se tenga. */
  reviewsUrl: 'https://www.google.com/maps/search/?api=1&query=El+Olivo+Taper%C3%ADa+Nerja',
  /** Vacío = no se muestra. Poner aquí el perfil oficial cuando se confirme (no se encontró ninguno público). */
  instagramUrl: '',
  /** Valoración pública en Google: 4,8 / 5 con 174 reseñas (dato del directorio esnerja.com, dic. 2026). Revisar de vez en cuando. */
  rating: { value: '4,8', count: '+170' },
  /** Horario: coincide con el publicado en directorios (dic. 2026). */
  hours: {
    open: { days: 'Miércoles — Domingo', short: 'Mié — Dom', slots: ['12:30 — 16:30', '20:00 — 00:00'] },
    closed: { days: 'Lunes — Martes', label: 'Cerrado' },
  },
};

export const award = {
  place: 'Segundo premio',
  number: '02',
  event: 'XII Ruta de la Tapa de Nerja',
  year: '2026',
  dish: ['Rollito de merluza', 'relleno de langostino', 'en salsa de puerros'],
  kicker: 'Un reconocimiento que sabe a Nerja.',
  text: 'Nuestra tapa fue una de las más votadas en la ruta que cada año reúne a Nerja alrededor de la mesa.',
  note: 'Reconocimiento confirmado por el Ayuntamiento de Nerja.',
  /** Foto del rollito premiado. Cuando exista, ponla en public/fotos/web/ y descomenta/ajusta: */
  image: null as Foto | null, // { src: '/fotos/web/premio.webp', width: 1400, height: 1750, alt: 'Rollito de merluza relleno de langostino en salsa de puerros' }
};

/**
 * Opiniones REALES de clientes (copiadas de Google con su nombre tal y como aparece).
 * Mientras esté vacío, la sección muestra solo la valoración y el enlace a Google.
 */
export const reviews: { text: string; author: string; source: string }[] = [];

export const pillars = [
  { title: 'Tapas', text: 'Pequeños bocados para descubrir y compartir.' },
  { title: 'Mediterráneo', text: 'Producto, sabor y cocina cercana.' },
  { title: 'Para compartir', text: 'Platos pensados para poner en el centro.' },
  { title: 'Sin prisas', text: 'Porque una buena mesa también se disfruta con tiempo.' },
];

export const nav = [
  { label: 'Inicio', href: '/' },
  { label: 'Carta', href: '/#cocina' }, // la carta solo se abre desde la sección "La cocina"
  { label: 'El Olivo', href: '/#el-olivo' },
  { label: 'Cómo llegar', href: '/#ven-a-vernos' },
];
