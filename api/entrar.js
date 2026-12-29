/* Recebe o código de acesso e abre a sessão. */
import { abreSessao } from '../lib/acesso.js';
import { leFormulario } from '../lib/formulario.js';
import { vai } from '../lib/pagina.js';

export async function POST(request) {
  const { dados, erro } = await leFormulario(request);
  if (erro) return erro;
  const cookie = abreSessao(dados.get('codigo') ?? '');
  return cookie ? vai('/materiais', cookie) : vai('/entrar#erro');
}

export const GET = () => vai('/entrar');
