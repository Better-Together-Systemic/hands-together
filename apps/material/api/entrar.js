/* Recebe o código de acesso e abre a sessão. */
import { abreSessao } from '../lib/acesso.js';
import { vai } from '../lib/pagina.js';

const TAMANHO_MAXIMO = 1024;

export async function POST(request) {
  const origem = request.headers.get('origin');
  if (origem && origem !== 'null' && new URL(origem).host !== request.headers.get('host')) {
    return new Response('Origem não permitida.', { status: 403 });
  }
  const corpo = await request.text();
  if (corpo.length > TAMANHO_MAXIMO) return new Response('Pedido grande demais.', { status: 413 });
  const cookie = abreSessao(new URLSearchParams(corpo).get('codigo') ?? '');
  return cookie ? vai('/materiais', cookie) : vai('/entrar#erro');
}

export const GET = () => vai('/entrar');
