import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { POST as entra } from '../api/aulas-entrar.js';
import { POST as sai } from '../api/aulas-sair.js';
import { abreSessao } from '../lib/acesso.js';
import { abreSessaoDasAulas, sessaoDasAulasValida } from '../lib/aulas.js';
import middleware from '../middleware.js';

const EMAIL = 'ana@exemplo.test';
const SENHA = 'Senha de teste, 1!';
const CODIGO = 'ABCD-EFGH-JKMN-PQRS';
const cookieDe = (setCookie) => setCookie.split(';')[0];
const pede = (caminho, cookie) =>
  middleware(new Request('https://m.test' + caminho, { headers: cookie ? { cookie } : {} }));
const passou = (r) => r.headers.has('x-middleware-next');
const envia = (funcao, dados, headers = {}) =>
  funcao(
    new Request('https://m.test/api/x', {
      method: 'POST',
      body: new URLSearchParams(dados).toString(),
      headers: { host: 'm.test', ...headers },
    }),
  );
const FECHADOS = [
  '/aulas',
  '/aulas.html',
  '/api/aulas-sair',
  '/estilos/aulas.css',
  '/scripts/aulas/aula-1.js',
  '/assets/aulas/aula-1/01.webp',
  '/scripts/aulas/aula-2.js',
  '/assets/aulas/aula-2/01.webp',
];

beforeEach(() => {
  process.env.SEGREDO_SESSAO = 's'.repeat(43);
  process.env.CODIGOS_ACESSO = CODIGO;
  process.env.AULAS_EMAILS = `${EMAIL}, Bia@Exemplo.test`;
  process.env.AULAS_SENHA = SENHA;
});

test('aulas: só entra e-mail da lista com a senha certa', () => {
  for (const e of [EMAIL, ' ANA@exemplo.test ', 'bia@exemplo.test'])
    assert.ok(sessaoDasAulasValida(cookieDe(abreSessaoDasAulas(e, SENHA))));
  for (const [e, s] of [
    [EMAIL, ''],
    [EMAIL, SENHA.toLowerCase()],
    ['outra@exemplo.test', SENHA],
    ['', SENHA],
    [`${EMAIL}, bia@exemplo.test`, SENHA],
  ])
    assert.equal(abreSessaoDasAulas(e, s), null);
});

test('aulas: cookie seguro, sem e-mail nem senha dentro', () => {
  const c = abreSessaoDasAulas(EMAIL, SENHA);
  for (const parte of ['__Host-', 'HttpOnly', 'Secure', 'SameSite=Lax', 'Path=/']) assert.ok(c.includes(parte));
  assert.ok(!/ana|exemplo|senha/i.test(c));
});

test('aulas: cookie adulterado, vencido, de e-mail retirado ou senha trocada não vale', () => {
  const c = cookieDe(abreSessaoDasAulas(EMAIL, SENHA));
  assert.equal(sessaoDasAulasValida(c.replace(/=\d/, '=9')), false);
  assert.equal(sessaoDasAulasValida(c + '.x'), false);
  assert.equal(sessaoDasAulasValida(c, Date.now() + 31 * 864e5), false);
  process.env.AULAS_SENHA = 'outra';
  assert.equal(sessaoDasAulasValida(c), false);
  process.env.AULAS_SENHA = SENHA;
  process.env.AULAS_EMAILS = 'bia@exemplo.test';
  assert.equal(sessaoDasAulasValida(c), false);
});

test('aulas: sem configuração ninguém entra', async () => {
  const c = cookieDe(abreSessaoDasAulas(EMAIL, SENHA));
  delete process.env.AULAS_SENHA;
  assert.equal(abreSessaoDasAulas(EMAIL, ''), null);
  assert.equal(sessaoDasAulasValida(c), false);
  const r = await envia(entra, { email: EMAIL, senha: '' });
  assert.equal(r.headers.get('location'), '/aulas-entrar#indisponivel');
});

test('aulas e produto não abrem um ao outro', () => {
  const aulas = cookieDe(abreSessaoDasAulas(EMAIL, SENHA));
  const produto = cookieDe(abreSessao(CODIGO));
  const disfarces = ['/%61ulas', '/AULAS', '//aulas', '/aulas/', '/assets/%61ulas/aula-1/01.webp', '/x/../aulas'];
  for (const p of [...FECHADOS, ...disfarces]) {
    assert.equal(passou(pede(p)), false, p);
    assert.equal(passou(pede(p, produto)), false, p);
  }
  for (const p of FECHADOS) assert.ok(passou(pede(p, aulas)), p);
  for (const p of ['/produto', '/materiais', '/scripts/produto/campos.js', '/%70roduto'])
    assert.equal(passou(pede(p, aulas)), false, p);
  assert.equal(pede('/aulas').headers.get('location'), '/aulas-entrar');
  for (const p of ['/aulas-entrar', '/api/aulas-entrar']) assert.ok(passou(pede(p)), p);
});

test('aulas: api entra, recusa, bloqueia outra origem e sai', async () => {
  const ok = await envia(entra, { email: EMAIL, senha: SENHA }, { origin: 'https://m.test' });
  assert.equal(ok.headers.get('location'), '/aulas');
  assert.ok(sessaoDasAulasValida(cookieDe(ok.headers.get('set-cookie'))));
  const erro = await envia(entra, { email: EMAIL, senha: 'x' });
  assert.equal(erro.headers.get('location'), '/aulas-entrar#erro');
  assert.equal(erro.headers.get('set-cookie'), null);
  for (const f of [entra, sai]) assert.equal((await envia(f, {}, { origin: 'https://mal.test' })).status, 403);
  assert.match((await envia(sai, {})).headers.get('set-cookie'), /^__Host-ht_aulas=; Max-Age=0/);
});
