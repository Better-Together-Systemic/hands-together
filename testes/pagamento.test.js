import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { GET as confirmar } from '../api/confirmar.js';
import { GET as materiais } from '../api/materiais.js';
import { abreSessao, codigoDaSessao, sessaoValida } from '../lib/acesso.js';

const COMPRA = 'cs_live_a1B2c3D4e5F6g7H8';
const PAGA = {
  status: 'complete',
  payment_status: 'paid',
  payment_link: { url: 'https://buy.stripe.com/cNibJ15huc1x78vblC9AA0s' },
  payment_intent: { latest_charge: { refunded: false, disputed: false } },
};
const stripe = (corpo, status = 200) => mock.method(globalThis, 'fetch', async () => Response.json(corpo, { status }));
const abre = (id = COMPRA) =>
  confirmar(new Request('https://m.test/api/confirmar?session_id=' + encodeURIComponent(id)));
const cookieDe = (r) => r.headers.get('set-cookie').split(';')[0];
const recusou = (r, destino = '/entrar#pagamento') => {
  assert.equal(r.headers.get('location'), destino);
  assert.equal(r.headers.get('set-cookie'), null);
};

beforeEach(() => {
  process.env.SEGREDO_SESSAO = 's'.repeat(43);
  process.env.STRIPE_CHAVE = 'rk_teste';
  delete process.env.CODIGOS_ACESSO;
  delete process.env.CODIGOS_BLOQUEADOS;
  delete process.env.LINK_PAGAMENTO;
  mock.method(console, 'error', () => {});
});
afterEach(() => mock.restoreAll());

test('compra paga abre Materiais, com os dois botões e um código que funciona', async () => {
  const f = stripe(PAGA);
  const r = await abre();
  assert.equal(r.headers.get('location'), '/materiais');
  assert.equal(f.mock.calls[0].arguments[0].origin, 'https://api.stripe.com');
  const html = await materiais(new Request('https://m.test/materiais', { headers: { cookie: cookieDe(r) } })).text();
  assert.ok(html.includes('href="/produto"') && html.includes('chat.whatsapp.com'));
  const codigo = html.match(/<strong id="codigo">([A-Z0-9-]+)</)[1];
  assert.ok(sessaoValida(abreSessao(codigo).split(';')[0]));
  assert.equal(abreSessao(codigo.slice(0, -1) + (codigo.endsWith('A') ? 'B' : 'A')), null);
});

test('Materiais sem sessão não mostra nada', async () => {
  const r = materiais(new Request('https://m.test/materiais'));
  assert.equal(r.headers.get('location'), '/entrar');
  assert.equal(await r.text(), '');
});

test('recusa compra não concluída, de outro produto, devolvida, contestada ou inexistente', async () => {
  for (const mudanca of [
    { status: 'open', payment_status: 'unpaid' },
    { status: 'expired' },
    { payment_status: 'no_payment_required' },
    { payment_link: null },
    { payment_link: { url: 'https://buy.stripe.com/outro' } },
    { payment_intent: { latest_charge: { refunded: true } } },
    { payment_intent: { latest_charge: { disputed: true } } },
  ]) {
    stripe({ ...PAGA, ...mudanca });
    recusou(await abre());
  }
  stripe({}, 404);
  recusou(await abre());
});

test('identificador inventado nem chega ao Stripe', async () => {
  const f = stripe(PAGA);
  for (const id of ['', 'cs_live_', '../customers', 'cs_live_abc/../../x1234567', '{CHECKOUT_SESSION_ID}'])
    recusou(await abre(id));
  assert.equal(f.mock.callCount(), 0);
});

test('pagamento em processamento espera, sem liberar', async () => {
  stripe({ ...PAGA, payment_status: 'unpaid' });
  const r = await abre();
  assert.equal(r.headers.get('set-cookie'), null);
  const html = await r.text();
  assert.ok(html.includes(COMPRA) && !html.includes('whatsapp'));
});

test('Stripe fora do ar ou sem chave não libera', async () => {
  stripe({}, 500);
  recusou(await abre(), '/entrar#indisponivel');
  delete process.env.STRIPE_CHAVE;
  recusou(await abre(), '/entrar#indisponivel');
});

test('bloquear pela compra ou pelo código derruba o acesso', async () => {
  stripe(PAGA);
  const cookie = cookieDe(await abre());
  for (const b of [COMPRA, codigoDaSessao(cookie)]) {
    process.env.CODIGOS_BLOQUEADOS = b;
    assert.equal(sessaoValida(cookie), false);
    recusou(await abre());
  }
});
