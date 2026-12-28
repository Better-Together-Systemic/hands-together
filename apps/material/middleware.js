/* Roda antes de qualquer arquivo ser entregue. Tudo é fechado, menos a lista LIVRES. */
import { next } from '@vercel/functions';
import { sessaoValida } from './lib/acesso.js';

export const config = { runtime: 'nodejs' };

const LIVRES = new Set(['/entrar', '/api/entrar', '/api/confirmar', '/estilos/entrar.css', '/estilos/fontes.css']);
const FONTE = /^\/assets\/fontes\/[a-z0-9-]+\.woff2$/;

export default function middleware(request) {
  const { pathname } = new URL(request.url);
  if (LIVRES.has(pathname) || FONTE.test(pathname) || sessaoValida(request.headers.get('cookie'))) return next();
  return new Response(null, { status: 307, headers: { Location: '/entrar', 'Cache-Control': 'no-store' } });
}
