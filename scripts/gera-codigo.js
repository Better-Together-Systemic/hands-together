/* Gera códigos de acesso e um segredo de sessão. Uso: npm run codigo -- 5 */
import { randomBytes, randomInt } from 'node:crypto';

const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sem 0/O, 1/I/L
const quantos = Math.max(1, Number.parseInt(process.argv[2] ?? '1', 10) || 1);
const grupo = () => Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
const codigos = Array.from({ length: quantos }, () => Array.from({ length: 4 }, grupo).join('-'));

console.log(`CODIGOS_ACESSO=${codigos.join(',')}`);
console.log(`SEGREDO_SESSAO=${randomBytes(32).toString('base64url')}`);
