/* Página /materiais: só para quem tem sessão. */
import { codigoDaSessao, formataCodigo } from '../lib/acesso.js';
import { pagina, vai } from '../lib/pagina.js';

const GRUPO = 'https://chat.whatsapp.com/FSGxXGsQwLK4geFMbmw3xK?s=cl&amp;p=i&amp;iam=2';

export function GET(request) {
  // o middleware já barra; esta segunda checagem protege se ele for alterado
  const codigo = codigoDaSessao(request.headers.get('cookie'));
  if (!codigo) return vai('/entrar');
  return pagina(
    'Materiais',
    `<p>O seu lugar está reservado. Comece por aqui:</p>
<a class="botao" href="/produto">Abrir o meu 2027</a>
<a class="botao claro" href="${GRUPO}" target="_blank" rel="noopener noreferrer">Entrar no grupo de WhatsApp</a>
<div class="codigo"><p>Guarde o seu código. Ele abre os materiais em outro aparelho. É pessoal, não compartilhe.</p>
<strong id="codigo">${formataCodigo(codigo)}</strong>
<button id="copiar" type="button">Copiar código</button>
<p class="so-leitor" id="copiado" role="status"></p></div>`,
    '/scripts/materiais/copiar.js',
  );
}
