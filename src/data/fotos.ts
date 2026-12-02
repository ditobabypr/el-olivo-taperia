/**
 * Fotografías REALES de El Olivo usadas en la web (todas están en public/fotos/).
 * Cada foto tiene además una versión ligera "-720.webp" para móvil (la genera `npm run fotos`).
 * Para cambiar una foto: sustituye el archivo (mismo nombre) o cambia aquí `src`, medidas y `alt`.
 */
export interface Foto { src: string; width: number; height: number; alt: string }

export const fotos = {
  rotulo: { src: '/fotos/web/fotohome.webp', width: 1400, height: 2489, alt: 'Rótulo iluminado de El Olivo Tapería en el comedor, con clientes cenando a la luz de las velas' },
  cartaMadera: { src: '/fotos/web/fotohome2.webp', width: 1152, height: 2048, alt: 'Carta de madera grabada de El Olivo junto a una copa de vino blanco y un plato de aceitunas' },
  comedor: { src: '/fotos/web/fotointerior.webp', width: 1400, height: 2489, alt: 'Comedor de El Olivo lleno de clientes levantando sus copas en un brindis' },
  grupo: { src: '/fotos/web/fotogrupo.webp', width: 1400, height: 788, alt: 'Un grupo numeroso de clientes y el equipo de El Olivo posando juntos y sonrientes en el comedor' },
  rotuloExterior: { src: '/fotos/web/rotulo-exterior.webp', width: 1400, height: 2096, alt: 'Rótulo de madera de El Olivo Tapería en la fachada, visto desde abajo' },
  equipoDos: { src: '/fotos/web/equipo-dos.webp', width: 1400, height: 2557, alt: 'Dos personas del equipo de El Olivo, abrazadas y sonrientes en el comedor' },
  compartirCubiertos: { src: '/fotos/web/compartir-cubiertos.webp', width: 1400, height: 2100, alt: 'Alguien se sirve con cuchillo y tenedor de una ración para compartir con gambas y huevo' },
  wok: { src: '/fotos/web/wok.webp', width: 1400, height: 2100, alt: 'Verduras salteándose en un wok al fuego en la cocina de El Olivo' },
  terraza: { src: '/fotos/web/terraza.webp', width: 1400, height: 2096, alt: 'Terraza de El Olivo bajo el toldo, con el rótulo de la tapería, mesas altas y clientes al sol' },
  vitrina: { src: '/fotos/web/vitrina-tapas.webp', width: 1400, height: 2100, alt: 'Bandejas de tapas recién hechas en la vitrina de la barra, con albóndigas en primer plano' },
  equipo: { src: '/fotos/web/fotoandrea.webp', width: 1400, height: 2488, alt: 'Dos personas del equipo de El Olivo sonriendo detrás de la barra' },
  brindis: { src: '/fotos/web/chocandovictoria.webp', width: 1400, height: 2489, alt: 'Amigos brindando con botellas alrededor de una mesa de El Olivo' },

  tapas: { src: '/fotos/carta/tapas-extras.webp', width: 1152, height: 2048, alt: 'Taco de maíz con pollo y verduras, una de las tapas de la carta' },
  frescas: { src: '/fotos/carta/frescas.webp', width: 546, height: 318, alt: 'Ensalada con pollo crujiente, tomate y lascas de queso' },
  panes: { src: '/fotos/carta/entre-panes.webp', width: 1400, height: 2489, alt: 'Tosta de salmón con sésamo negro servida sobre una bandeja' },
  soloParaTi: { src: '/fotos/carta/solo-para-ti.webp', width: 1400, height: 2489, alt: 'Salteado con gambas y verduras servido en un cuenco verde' },
  compartir: { src: '/fotos/carta/aqui-se-comparte.webp', width: 605, height: 621, alt: 'Ración para compartir coronada con huevo frito, en un cuenco verde' },
  postre: { src: '/fotos/carta/dulce-pecado.webp', width: 1152, height: 2048, alt: 'Porción de tarta de Toblerone con hilos de chocolate y nata' },
} satisfies Record<string, Foto>;
