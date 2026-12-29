/* Folha em branco: a pessoa digita ou escreve à mão. Um traço é uma lista [x, y, x, y, ...]. */
import { carregaTracos, salvaTracos } from './armazenamento.js';
import { el } from '../comum/util.js';

/* medidas da folha; os traços são guardados nesta escala */
export const LARGURA = 1000;
export const ALTURA = 1296;
export const PAUTA = 72; // distância entre as linhas
export const MARGEM = 88;
const NITIDEZ = 2; // pixels da tela por unidade da folha

/* k: escala; dx, dy: deslocamento no destino */
export const desenhaTracos = (x, tracos, k = 1, dx = 0, dy = 0) => {
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#5c0f24';
  x.lineWidth = 5 * k;
  for (const t of tracos) {
    x.beginPath();
    x.moveTo(t[0] * k + dx, t[1] * k + dy);
    if (t.length === 2) x.lineTo(t[0] * k + dx + 0.1, t[1] * k + dy);
    /* curvas pelos pontos médios deixam a letra suave */
    let i = 2;
    for (; i + 3 < t.length; i += 2) {
      const mx = (t[i] + t[i + 2]) / 2;
      const my = (t[i + 1] + t[i + 3]) / 2;
      x.quadraticCurveTo(t[i] * k + dx, t[i + 1] * k + dy, mx * k + dx, my * k + dy);
    }
    if (i < t.length) x.lineTo(t[i] * k + dx, t[i + 1] * k + dy);
    x.stroke();
  }
};

/* Chame depois de recuperar os textos salvos. */
export function iniciaFolha({ aoMudar, aoFalhar }) {
  const texto = el('livre');
  const tela = el('tela');
  const x = tela.getContext('2d');
  x.scale(NITIDEZ, NITIDEZ);
  let tracos = carregaTracos();
  let atual = null;

  const redesenha = () => {
    x.clearRect(0, 0, LARGURA, ALTURA);
    desenhaTracos(x, tracos);
    el('desfaz').disabled = el('limpa').disabled = !tracos.length;
  };

  const escreveAMao = (sim) => {
    texto.hidden = sim;
    tela.hidden = el('fer').hidden = el('limite').hidden = !sim;
    el('m-mao').setAttribute('aria-pressed', sim);
    el('m-dig').setAttribute('aria-pressed', !sim);
  };

  const terminou = () => {
    redesenha();
    aoMudar();
    if (!salvaTracos(tracos)) aoFalhar();
  };

  const ponto = (e) => {
    const b = tela.getBoundingClientRect();
    const px = ((e.clientX - b.left) / b.width) * LARGURA;
    const py = ((e.clientY - b.top) / b.height) * ALTURA;
    const dentro = px >= 0 && px <= LARGURA && py >= 0 && py <= ALTURA;
    return dentro ? [Math.round(px), Math.round(py)] : null;
  };

  el('m-dig').addEventListener('click', () => {
    escreveAMao(false);
    texto.focus();
  });
  el('m-mao').addEventListener('click', () => escreveAMao(true));

  /* sair da folha termina o traço; voltar, sem soltar, começa outro */
  const continua = (e) => {
    const p = ponto(e);
    if (!p) {
      atual.traco = null;
      return;
    }
    const { traco } = atual;
    if (!traco) {
      atual.traco = p;
      tracos.push(p);
    } else if (Math.hypot(p[0] - traco.at(-2), p[1] - traco.at(-1)) > 2) {
      traco.push(...p);
      desenhaTracos(x, [traco.slice(-4)]);
    }
  };

  tela.addEventListener('pointerdown', (e) => {
    if (atual || e.button) return;
    e.preventDefault();
    try {
      tela.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura, o traço só termina se sair da folha */
    }
    atual = { id: e.pointerId, traco: null };
    continua(e);
    redesenha();
  });
  tela.addEventListener('pointermove', (e) => {
    if (e.pointerId !== atual?.id) return;
    const passos = e.getCoalescedEvents?.() ?? [];
    for (const c of passos.length ? passos : [e]) continua(c);
  });
  const solta = (e) => {
    if (e.pointerId !== atual?.id) return;
    atual = null;
    terminou();
  };
  tela.addEventListener('pointerup', solta);
  tela.addEventListener('pointercancel', solta);

  el('desfaz').addEventListener('click', () => {
    tracos.pop();
    terminou();
  });
  el('limpa').addEventListener('click', () => {
    tracos = [];
    terminou();
  });

  redesenha();
  if (tracos.length && !texto.value.trim()) escreveAMao(true);

  return {
    tracos: () => tracos,
    preenchida: () => !!texto.value.trim() || tracos.length > 0,
    esvazia: () => {
      texto.value = '';
      tracos = [];
      redesenha();
      escreveAMao(false);
    },
  };
}
