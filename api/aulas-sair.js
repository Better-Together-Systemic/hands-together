/* Encerra a sessão das aulas neste aparelho. */
import { fechaSessaoDasAulas } from '../lib/aulas.js';
import { leFormulario } from '../lib/formulario.js';
import { vai } from '../lib/pagina.js';

export async function POST(request) {
  const { erro } = await leFormulario(request);
  return erro ?? vai('/aulas-entrar', fechaSessaoDasAulas());
}

export const GET = () => vai('/aulas');
