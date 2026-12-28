/* Servidor local que imita a Vercel (vercel.json, middleware e api/). Só para desenvolvimento. */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [app, porta = '3000'] = process.argv.slice(2);
const raiz = path.resolve(import.meta.dirname, '../apps', app ?? '');
if (!app || !existsSync(path.join(raiz, 'vercel.json'))) {
  console.error('Uso: node scripts/dev.js <convite|material> [porta]');
  process.exit(1);
}
const envLocal = path.join(raiz, '.env.local');
if (existsSync(envLocal)) process.loadEnvFile(envLocal);

const vercel = JSON.parse(await readFile(path.join(raiz, 'vercel.json'), 'utf8'));
const publico = path.join(raiz, vercel.outputDirectory);
const importa = async (rel) => {
  const arquivo = path.join(raiz, rel);
  return existsSync(arquivo) ? import(pathToFileURL(arquivo)) : null;
};
const middleware = (await importa('middleware.js'))?.default;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const arquivoEstatico = async (pathname) => {
  const rel = pathname === '/' ? '/index.html' : path.extname(pathname) ? pathname : pathname + '.html';
  const arquivo = path.join(publico, rel);
  if (!arquivo.startsWith(publico + path.sep)) return new Response('Não encontrado', { status: 404 });
  try {
    const tipo = TIPOS[path.extname(arquivo)] ?? 'application/octet-stream';
    return new Response(await readFile(arquivo), { headers: { 'Content-Type': tipo } });
  } catch {
    return new Response('Não encontrado', { status: 404 });
  }
};

const responde = async (request) => {
  const pathname = decodeURIComponent(new URL(request.url).pathname);
  const barrado = await middleware?.(request);
  if (barrado && !barrado.headers.has('x-middleware-next')) return barrado;
  const destino = vercel.rewrites?.find((r) => r.source === pathname)?.destination ?? pathname;
  if (/^\/api\/[a-z-]+$/.test(destino)) {
    const funcao = (await importa(destino + '.js'))?.[request.method];
    return funcao ? funcao(request) : new Response('Não permitido', { status: 405 });
  }
  return arquivoEstatico(pathname);
};

http
  .createServer(async (req, res) => {
    try {
      const partes = [];
      for await (const p of req) partes.push(p);
      const comCorpo = !['GET', 'HEAD'].includes(req.method);
      const resposta = await responde(
        new Request(`http://${req.headers.host}${req.url}`, {
          method: req.method,
          headers: req.headers,
          body: comCorpo ? Buffer.concat(partes) : undefined,
        }),
      );
      for (const regra of vercel.headers ?? []) {
        if (!new RegExp(`^${regra.source}$`).test(req.url.split('?')[0])) continue;
        for (const { key, value } of regra.headers) {
          // em http://localhost não há HTTPS para forçar
          if (key === 'Strict-Transport-Security') continue;
          res.setHeader(key, value.replace(/; upgrade-insecure-requests/, ''));
        }
      }
      resposta.headers.forEach((v, k) => res.setHeader(k, v));
      res.writeHead(resposta.status);
      res.end(Buffer.from(await resposta.arrayBuffer()));
    } catch (e) {
      console.error(e);
      res.writeHead(500).end('Erro');
    }
  })
  .listen(Number(porta), '127.0.0.1', () => console.log(`${app}: http://localhost:${porta}`));
