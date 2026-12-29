/* Recebe o e-mail e a senha e abre a sessão das aulas. */
import { abreSessaoDasAulas, aulasConfiguradas } from '../lib/aulas.js';
import { leFormulario } from '../lib/formulario.js';
import { vai } from '../lib/pagina.js';

export async function POST(request) {
  const { dados, erro } = await leFormulario(request);
  if (erro) return erro;
  if (!aulasConfiguradas()) {
    console.error('AULAS_EMAILS ou AULAS_SENHA ausente: ninguém entra nas aulas.');
    return vai('/aulas-entrar#indisponivel');
  }
  const cookie = abreSessaoDasAulas(dados.get('email') ?? '', dados.get('senha') ?? '');
  return cookie ? vai('/aulas', cookie) : vai('/aulas-entrar#erro');
}

export const GET = () => vai('/aulas-entrar');
