/* O Stripe traz a pessoa para cá depois do pagamento: /api/confirmar?session_id={CHECKOUT_SESSION_ID} */
import { abreSessaoDaCompra } from '../lib/acesso.js';
import { pagina, vai } from '../lib/pagina.js';
import { situacaoDaCompra } from '../lib/stripe.js';

export async function GET(request) {
  const compra = new URL(request.url).searchParams.get('session_id') ?? '';
  let situacao;
  try {
    situacao = await situacaoDaCompra(compra);
  } catch (e) {
    console.error('Falha ao confirmar pagamento:', e.message);
    return vai('/entrar#indisponivel');
  }
  if (situacao === 'pendente') {
    // compra já passou por ehCompra(): só letras, números e _
    return pagina(
      'Falta pouco!',
      `<p>O seu pagamento ainda está sendo processado.</p>
<p>Guarde o link desta página. Quando o pagamento for confirmado, abra de novo para entrar.</p>
<a class="botao" href="/api/confirmar?session_id=${compra}">Já foi confirmado? Verificar</a>`,
    );
  }
  const cookie = situacao === 'pago' && abreSessaoDaCompra(compra);
  return cookie ? vai('/materiais', cookie) : vai('/entrar#pagamento');
}
