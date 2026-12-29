/*
 * Controle de acesso ao material pago.
 *
 * Há dois tipos de código:
 * - pessoal: criado a partir da compra no Stripe. É assinado, então não precisa de banco de dados.
 * - manual: listado em CODIGOS_ACESSO, para convidados e suporte (opcional).
 *
 * SEGREDO_SESSAO (32 caracteres ou mais) assina tudo. Sem ele, ninguém entra.
 * CODIGOS_BLOQUEADOS cancela acessos: aceita códigos ou identificadores de compra (cs_...).
 */
import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE = '__Host-ht_sessao';
const DURACAO_S = 90 * 24 * 60 * 60;
const MINIMO_MANUAL = 16;
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
const TAMANHO_ID = 8;
const TAMANHO_PROVA = 12;

const normaliza = (c) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const lista = (v) =>
  (v ?? '')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);

export const segredo = () => {
  const s = process.env.SEGREDO_SESSAO ?? '';
  if (s.length >= 32) return s;
  console.error('SEGREDO_SESSAO ausente ou com menos de 32 caracteres: acesso bloqueado.');
  return null;
};

export const hmac = (chave, texto) => createHmac('sha256', chave).update(texto).digest();
const emLetras = (bytes, n) => Array.from(bytes.subarray(0, n), (b) => LETRAS[b % LETRAS.length]).join('');

export const iguais = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export const leCookie = (cabecalho, nome) =>
  (cabecalho ?? '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(nome + '='))
    ?.slice(nome.length + 1) ?? '';

/* ---------- códigos ---------- */
const comProva = (chave, id) => id + emLetras(hmac(chave, 'pessoal:' + id), TAMANHO_PROVA);
const codigoDaCompra = (chave, compra) => comProva(chave, emLetras(hmac(chave, 'compra:' + compra), TAMANHO_ID));
const ehPessoal = (chave, codigo) =>
  codigo.length === TAMANHO_ID + TAMANHO_PROVA && iguais(codigo, comProva(chave, codigo.slice(0, TAMANHO_ID)));

const ehManual = (codigo) =>
  lista(process.env.CODIGOS_ACESSO)
    .map(normaliza)
    .filter((c) => c.length >= MINIMO_MANUAL)
    .some((c) => iguais(c, codigo));

const bloqueado = (chave, codigo) =>
  lista(process.env.CODIGOS_BLOQUEADOS).some(
    (b) => (b.startsWith('cs_') ? codigoDaCompra(chave, b) : normaliza(b)) === codigo,
  );

const codigoVale = (chave, codigo) => (ehPessoal(chave, codigo) || ehManual(codigo)) && !bloqueado(chave, codigo);

/* ---------- sessão ---------- */
const assinaturaDe = (chave, dados) => hmac(chave, 'sessao:' + dados).toString('base64url');

/* Devolve o cabeçalho Set-Cookie, ou null se o código não vale. */
export function abreSessao(codigo, agora = Date.now()) {
  const chave = segredo();
  const limpo = normaliza(codigo);
  if (!chave || !codigoVale(chave, limpo)) return null;
  const dados = `${Math.floor(agora / 1000) + DURACAO_S}.${limpo}`;
  return `${COOKIE}=${dados}.${assinaturaDe(chave, dados)}; Path=/; Max-Age=${DURACAO_S}; HttpOnly; Secure; SameSite=Lax`;
}

/* Só chame depois de confirmar o pagamento. */
export function abreSessaoDaCompra(compra, agora = Date.now()) {
  const chave = segredo();
  return chave && abreSessao(codigoDaCompra(chave, compra), agora);
}

/* Devolve o código de quem está na sessão, ou null. Códigos retirados ou bloqueados derrubam a sessão. */
export function codigoDaSessao(cabecalhoCookie, agora = Date.now()) {
  const [validade, codigo, assinatura, resto] = leCookie(cabecalhoCookie, COOKIE).split('.');
  if (!validade || !codigo || !assinatura || resto !== undefined) return null;
  const chave = segredo();
  if (!chave || !iguais(assinatura, assinaturaDe(chave, `${validade}.${codigo}`))) return null;
  return Number(validade) > agora / 1000 && codigoVale(chave, codigo) ? codigo : null;
}

export const sessaoValida = (cabecalhoCookie, agora) => codigoDaSessao(cabecalhoCookie, agora) !== null;

export const formataCodigo = (codigo) => codigo.match(/.{1,4}/g).join('-');
