/*
 * Login da página Aulas, separado do acesso ao produto.
 *
 * Quem entra está em AULAS_EMAILS e usa AULAS_SENHA. Os dois ficam só nas variáveis da Vercel.
 * O cookie leva apenas a validade e uma assinatura: tirar um e-mail ou trocar a senha derruba a sessão.
 */
import { hmac, iguais, leCookie, lista, segredo } from './acesso.js';

const COOKIE = '__Host-ht_aulas';
const DURACAO_S = 30 * 24 * 60 * 60;
const ATRIBUTOS = 'Path=/; HttpOnly; Secure; SameSite=Lax';

const normaliza = (email) => email.trim().toLowerCase();

const configuracao = () => {
  const chave = segredo();
  const emails = lista(process.env.AULAS_EMAILS).map(normaliza);
  const senha = process.env.AULAS_SENHA ?? '';
  return chave && emails.length && senha ? { chave, emails, senha } : null;
};

const assinaturaDe = ({ chave, senha }, email, validade) =>
  hmac(chave, `aulas:${validade}\n${email}\n${senha}`).toString('base64url');

export const aulasConfiguradas = () => configuracao() !== null;

/* Devolve o cabeçalho Set-Cookie, ou null se o e-mail ou a senha não valem. */
export function abreSessaoDasAulas(email, senha, agora = Date.now()) {
  const c = configuracao();
  if (!c) return null;
  const limpo = normaliza(email);
  const senhaCerta = iguais(hmac(c.chave, senha), hmac(c.chave, c.senha));
  if (!c.emails.includes(limpo) || !senhaCerta) return null;
  const validade = Math.floor(agora / 1000) + DURACAO_S;
  return `${COOKIE}=${validade}.${assinaturaDe(c, limpo, validade)}; Max-Age=${DURACAO_S}; ${ATRIBUTOS}`;
}

export const fechaSessaoDasAulas = () => `${COOKIE}=; Max-Age=0; ${ATRIBUTOS}`;

export function sessaoDasAulasValida(cabecalhoCookie, agora = Date.now()) {
  const [validade, assinatura, resto] = leCookie(cabecalhoCookie, COOKIE).split('.');
  if (!validade || !assinatura || resto !== undefined || !(Number(validade) > agora / 1000)) return false;
  const c = configuracao();
  return c !== null && c.emails.some((email) => iguais(assinatura, assinaturaDe(c, email, validade)));
}
