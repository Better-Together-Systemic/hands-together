/*
 * Pergunta ao Stripe se uma compra foi mesmo paga.
 * STRIPE_CHAVE: chave restrita, só de leitura. LINK_PAGAMENTO só é preciso para usar outro link (testes).
 */
const LINK_PADRAO = 'https://buy.stripe.com/cNibJ15huc1x78vblC9AA0s';

export const ehCompra = (id) => /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id);

/* 'pago' | 'pendente' | 'recusado'. Lança erro se o Stripe não responder como esperado. */
export async function situacaoDaCompra(id) {
  if (!ehCompra(id)) return 'recusado';
  const chave = process.env.STRIPE_CHAVE;
  if (!chave) throw new Error('STRIPE_CHAVE não configurada.');

  const url = new URL(`https://api.stripe.com/v1/checkout/sessions/${id}`);
  url.searchParams.append('expand[]', 'payment_link');
  url.searchParams.append('expand[]', 'payment_intent.latest_charge');
  const r = await fetch(url, { headers: { Authorization: `Bearer ${chave}` }, signal: AbortSignal.timeout(10_000) });
  if (r.status === 404) return 'recusado';
  if (!r.ok) throw new Error(`Stripe respondeu ${r.status}.`);

  const compra = await r.json();
  // outra venda da mesma conta não dá acesso a este produto
  if (compra.payment_link?.url !== (process.env.LINK_PAGAMENTO || LINK_PADRAO)) return 'recusado';
  if (compra.status !== 'complete') return 'recusado';
  if (compra.payment_status === 'unpaid') return 'pendente';
  if (compra.payment_status !== 'paid') return 'recusado';
  const cobranca = compra.payment_intent?.latest_charge;
  return cobranca?.refunded || cobranca?.disputed ? 'recusado' : 'pago';
}
