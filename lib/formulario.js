/* Lê um formulário enviado pelo próprio site. Devolve { dados } ou { erro }, já com a resposta pronta. */
const TAMANHO_MAXIMO = 1024;

export async function leFormulario(request) {
  const origem = request.headers.get('origin');
  if (origem && origem !== 'null' && new URL(origem).host !== request.headers.get('host')) {
    return { erro: new Response('Origem não permitida.', { status: 403 }) };
  }
  const corpo = await request.text();
  if (corpo.length > TAMANHO_MAXIMO) return { erro: new Response('Pedido grande demais.', { status: 413 }) };
  return { dados: new URLSearchParams(corpo) };
}
