import type { APIRoute } from 'astro';
import { LANGS } from '../data/menu';

/** sitemap.xml con todas las páginas. Necesita `site` en astro.config.mjs (las URLs deben ser absolutas). */
const PATHS = ['/', '/carta/', ...LANGS.map((l) => `/carta/${l}/`)];

export const GET: APIRoute = ({ site }) => {
  const urls = site ? PATHS.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n') : '';
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
