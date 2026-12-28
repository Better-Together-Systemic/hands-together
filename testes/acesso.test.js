import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { GET, POST } from '../api/entrar.js';
import { abreSessao, sessaoValida } from '../lib/acesso.js';
import middleware from '../middleware.js';

const CODIGO = 'ABCD-EFGH-JKMN-PQRS';
const cookieDe = (setCookie) => setCookie.split(';')[0];
const pede = (caminho, cookie) =>
  middleware(new Request('https://m.test' + caminho, { headers: cookie ? { cookie } : {} }));
const passou = (r) => r.headers.has('x-middleware-next');
const envia = (corpo, headers = {}) =>
  POST(
    new Request('https://m.test/api/entrar', { method: 'POST', body: corpo, headers: { host: 'm.test', ...headers } }),
  );

beforeEach(() => {
  process.env.CODIGOS_ACESSO = `${CODIGO}, 2222-3333-4444-5555`;
  process.env.SEGREDO_SESSAO = 's'.repeat(43);
});

test('código certo abre a sessão, com ou sem hífens e minúsculas', () => {
  for (const c of [CODIGO, 'abcdefghjkmnpqrs', ` ${CODIGO} `]) assert.ok(sessaoValida(cookieDe(abreSessao(c))));
});

test('código errado ou vazio não abre', () => {
  for (const c of ['', 'ABCD', 'ABCD-EFGH-JKMN-PQRT', `${CODIGO},2222-3333-4444-5555`])
    assert.equal(abreSessao(c), null);
});

test('cookie é seguro', () => {
  const c = abreSessao(CODIGO);
  for (const parte of ['__Host-', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(parte));
});

test('cookie adulterado, vencido ou de código retirado não vale', () => {
  const c = cookieDe(abreSessao(CODIGO));
  assert.equal(sessaoValida(c.replace(/=\d/, '=9')), false);
  assert.equal(sessaoValida(c + '.x'), false);
  assert.equal(sessaoValida(c, Date.now() + 91 * 864e5), false);
  process.env.CODIGOS_ACESSO = '2222-3333-4444-5555';
  assert.equal(sessaoValida(c), false);
});

test('sem configuração, ou com valores fracos, tudo fica fechado', () => {
  const c = cookieDe(abreSessao(CODIGO));
  process.env.CODIGOS_ACESSO = 'CURTO,';
  assert.equal(abreSessao('CURTO'), null);
  assert.equal(abreSessao(''), null);
  delete process.env.SEGREDO_SESSAO;
  assert.equal(abreSessao(CODIGO), null);
  assert.equal(sessaoValida(c), false);
});

test('middleware fecha o material e libera só o convite e a entrada', () => {
  const fechados = [
    '/produto',
    '/produto.html',
    '/materiais',
    '/api/materiais',
    '/scripts/produto/campos.js',
    '/estilos/produto.css',
  ];
  const truques = [
    '/entrar/',
    '/ENTRAR',
    '//',
    '/produto/',
    '/PRODUTO',
    '/entrar/../produto',
    '/%70roduto',
    '/assets/fontes/../../produto',
    '/assets/fontes/%2e%2e/produto.html',
    '/scripts/comum/../produto/campos.js',
    '/scripts/comum/..%2fproduto%2fcampos.js',
  ];
  for (const p of [...fechados, ...truques]) assert.equal(passou(pede(p)), false, p);
  for (const p of [
    '/',
    '/entrar',
    '/api/entrar',
    '/api/confirmar',
    '/estilos/convite.css',
    '/scripts/comum/moeda.js',
    '/scripts/convite/principal.js',
    '/assets/imagens/moeda-2027.webp',
    '/assets/fontes/mulish-500.woff2',
  ])
    assert.ok(passou(pede(p)), p);
  const c = cookieDe(abreSessao(CODIGO));
  for (const p of fechados) assert.ok(passou(pede(p, c)), p);
});

test('api: entra, recusa e bloqueia outra origem', async () => {
  const ok = await envia('codigo=' + CODIGO, { origin: 'https://m.test' });
  assert.equal(ok.status, 303);
  assert.equal(ok.headers.get('location'), '/materiais');
  assert.ok(sessaoValida(cookieDe(ok.headers.get('set-cookie'))));
  const erro = await envia('codigo=errado');
  assert.equal(erro.headers.get('location'), '/entrar#erro');
  assert.equal(erro.headers.get('set-cookie'), null);
  assert.equal((await envia('codigo=' + CODIGO, { origin: 'https://mal.test' })).status, 403);
  assert.equal((await envia('codigo=' + 'A'.repeat(2000))).status, 413);
  assert.equal(GET().headers.get('location'), '/entrar');
});
