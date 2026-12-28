/*
 * Roda antes de qualquer arquivo ser entregue. Tudo é fechado, menos o que está em LIVRES e PASTAS_LIVRES.
 * Arquivo novo do convite fora dessas pastas precisa entrar na lista; arquivo do produto, nunca.
 */
import { next } from '@vercel/functions';
import { sessaoValida } from './lib/acesso.js';

export const config = { runtime: 'nodejs' };

const LIVRES = new Set([
  '/',
  '/entrar',
  '/api/entrar',
  '/api/confirmar',
  '/estilos/convite.css',
  '/estilos/entrar.css',
  '/estilos/fontes.css',
]);
const PASTAS_LIVRES = /^\/(assets\/(fontes|imagens)|scripts\/(comum|convite))\/[a-z0-9-]+\.[a-z0-9]+$/;

export default function middleware(request) {
  const { pathname } = new URL(request.url);
  if (LIVRES.has(pathname) || PASTAS_LIVRES.test(pathname) || sessaoValida(request.headers.get('cookie')))
    return next();
  return new Response(null, { status: 307, headers: { Location: '/entrar', 'Cache-Control': 'no-store' } });
}
