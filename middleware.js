/*
 * Roda antes de qualquer arquivo ser entregue. Tudo é fechado, menos o que está em LIVRES e PASTAS_LIVRES.
 * Arquivo novo do convite fora dessas pastas precisa entrar na lista; arquivo do produto, nunca.
 *
 * As aulas têm login próprio: quem comprou o produto não entra nelas, e quem entra nelas não abre o produto.
 * Todo arquivo das aulas precisa ter "aulas" no endereço.
 */
import { next } from '@vercel/functions';
import { sessaoValida } from './lib/acesso.js';
import { sessaoDasAulasValida } from './lib/aulas.js';

export const config = { runtime: 'nodejs' };

const LIVRES = new Set([
  '/',
  '/entrar',
  '/api/entrar',
  '/api/confirmar',
  '/aulas-entrar',
  '/api/aulas-entrar',
  '/estilos/convite.css',
  '/estilos/entrar.css',
  '/estilos/fontes.css',
]);
const PASTAS_LIVRES = /^\/(assets\/(fontes|imagens)|scripts\/(comum|convite))\/[a-z0-9-]+\.[a-z0-9]+$/;

const barra = (destino) =>
  new Response(null, { status: 307, headers: { Location: destino, 'Cache-Control': 'no-store' } });

export default function middleware(request) {
  const { pathname } = new URL(request.url);
  if (LIVRES.has(pathname) || PASTAS_LIVRES.test(pathname)) return next();
  // nenhum arquivo do site usa %; assim ninguém disfarça um endereço das aulas (/%61ulas)
  if (pathname.includes('%')) return barra('/entrar');
  const cookie = request.headers.get('cookie');
  if (/aulas/i.test(pathname)) return sessaoDasAulasValida(cookie) ? next() : barra('/aulas-entrar');
  return sessaoValida(cookie) ? next() : barra('/entrar');
}
