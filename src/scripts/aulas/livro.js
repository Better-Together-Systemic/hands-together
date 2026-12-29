/* Livro que folheia: arrastar, tocar no canto, botões, setas do teclado, trilho e tela cheia. */
import { calmo, el } from '../comum/util.js';
import { PageFlip } from './page-flip.js';
import { tocaPagina } from './som.js';

const LARGURA = 1600;
const ALTURA = 900;
// páginas carregadas antes e depois da atual; o resto só vem quando a pessoa chega perto
const ANTES = 2;
const DEPOIS = 4;

export function montaLivro(paginas) {
  const leitor = el('leitor');
  const trilho = el('trilho');
  const total = paginas.length;
  let atual = 0;

  const folhas = paginas.map(({ texto }, i) => {
    const folha = document.createElement('div');
    folha.className = 'pagina';
    const img = new Image(LARGURA, ALTURA);
    img.alt = `Página ${i + 1}. ${texto}`;
    img.draggable = false;
    folha.append(img);
    return folha;
  });
  const carrega = (centro) => {
    for (let i = Math.max(0, centro - ANTES); i <= Math.min(total - 1, centro + DEPOIS); i++) {
      const img = folhas[i].firstChild;
      if (!img.src) img.src = paginas[i].imagem;
    }
  };
  carrega(0);

  const base = document.createElement('div');
  el('livro').append(base);
  const livro = new PageFlip(base, {
    width: LARGURA,
    height: ALTURA,
    size: 'stretch',
    // a página é deitada: largura mínima alta mantém uma por vez
    minWidth: 4000,
    maxWidth: 4000,
    minHeight: 50,
    maxHeight: 4000,
    maxShadowOpacity: 0.45,
    flippingTime: 800,
    mobileScrollSupport: true,
  });
  livro.loadFromHTML(folhas);
  // a biblioteca aplica as medidas mínimas no elemento; aqui quem manda é o espaço da tela
  base.style.minWidth = '0';
  base.style.minHeight = '0';

  const atualiza = () => {
    atual = livro.getCurrentPageIndex();
    carrega(atual);
    el('conta').textContent = `${atual + 1} de ${total}`;
    trilho.value = atual + 1;
    el('anterior').disabled = atual === 0;
    el('proxima').disabled = atual === total - 1;
  };
  trilho.max = total;
  atualiza();
  livro.on('flip', atualiza);
  livro.on('changeState', ({ data }) => data === 'flipping' && tocaPagina());

  const vira = (passo) => {
    const destino = atual + passo;
    if (destino < 0 || destino >= total) return;
    if (calmo) {
      livro.turnToPage(destino);
      tocaPagina();
    } else if (passo > 0) livro.flipNext();
    else livro.flipPrev();
  };
  el('anterior').addEventListener('click', () => vira(-1));
  el('proxima').addEventListener('click', () => vira(1));
  trilho.addEventListener('input', () => livro.turnToPage(trilho.value - 1));
  addEventListener('keydown', (e) => {
    if (e.target.closest?.('input, textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') vira(1);
    if (e.key === 'ArrowLeft') vira(-1);
    if (e.key === 'Escape') amplia(false);
  });

  // no iPhone não há tela cheia para páginas: o leitor ocupa a janela toda
  const cheia = el('cheia');
  const amplia = (sim) => {
    leitor.classList.toggle('ampliado', sim);
    document.body.classList.toggle('parado', sim);
    cheia.setAttribute('aria-pressed', sim);
  };
  cheia.addEventListener('click', async () => {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (leitor.classList.contains('ampliado')) return amplia(false);
    amplia(true);
    try {
      await leitor.requestFullscreen();
    } catch {}
  });
  document.addEventListener('fullscreenchange', () => amplia(!!document.fullscreenElement));

  new ResizeObserver(() => livro.update()).observe(el('livro'));
}
