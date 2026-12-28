/* Botão "Copiar código" da página Materiais. */
const botao = document.getElementById('copiar');
const codigo = document.getElementById('codigo');
const aviso = document.getElementById('copiado');
let volta;

botao.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(codigo.textContent);
    botao.textContent = 'Copiado!';
    aviso.textContent = 'Código copiado.';
  } catch {
    // sem permissão para copiar: deixa o código selecionado para a pessoa copiar
    getSelection().selectAllChildren(codigo);
    botao.textContent = 'Código selecionado, agora copie';
    aviso.textContent = 'Não foi possível copiar sozinho. O código está selecionado.';
  }
  clearTimeout(volta);
  volta = setTimeout(() => {
    botao.textContent = 'Copiar código';
    aviso.textContent = '';
  }, 3000);
});
