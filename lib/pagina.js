/* Páginas curtas montadas no servidor, com o visual de entrar.html. O conteúdo recebido já deve ser seguro. */
export const pagina = (titulo, conteudo, script) =>
  new Response(
    `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${titulo}</title>
<meta name="robots" content="noindex,nofollow">
<link rel="stylesheet" href="/estilos/fontes.css">
<link rel="stylesheet" href="/estilos/entrar.css">${script ? `
<script type="module" src="${script}"></script>` : ''}
</head>
<body>
<main>
<h1>${titulo}</h1>
${conteudo}
</main>
</body>
</html>
`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store' } },
  );

export const vai = (destino, cookie) => {
  const headers = new Headers({ Location: destino, 'Cache-Control': 'no-store' });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(null, { status: 303, headers });
};
