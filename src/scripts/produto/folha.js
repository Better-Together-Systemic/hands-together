/* Folha em branco: a pessoa digita ou escreve à mão. Um traço é uma lista [x, y, x, y, ...]. */
import { carregaTracos, salvaTracos } from './armazenamento.js';
import { el } from '../comum/util.js';

export const LARGURA = 1000;
export const ALTURA = 1200;

/* k: escala; dx, dy: deslocamento no destino */
export const desenhaTracos = (x, tracos, k = 1, dx = 0, dy = 0) => {
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#5c0f24';
  x.lineWidth = 6 * k;
  for (const t of tracos) {
    x.beginPath();
    x.moveTo(t[0] * k + dx, t[1] * k + dy);
    if (t.length === 2) x.lineTo(t[0] * k + dx + 0.1, t[1] * k + dy);
    for (let i = 2; i < t.length; i += 2) x.lineTo(t[i] * k + dx, t[i + 1] * k + dy);
    x.stroke();
  }
};

/* Chame depois de recuperar os textos salvos. */
export function iniciaFolha({ aoMudar, aoFalhar }) {
  const texto = el('livre');
  const tela = el('tela');
  const x = tela.getContext('2d');
  let tracos = carregaTracos();
  let atual = null;

  const redesenha = () => {
    x.clearRect(0, 0, LARGURA, ALTURA);
    desenhaTracos(x, tracos);
    el('desfaz').disabled = el('limpa').disabled = !tracos.length;
  };

  const escreveAMao = (sim) => {
    texto.hidden = sim;
    el('mao').hidden = !sim;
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
    return [
      Math.round(((e.clientX - b.left) / b.width) * LARGURA),
      Math.round(((e.clientY - b.top) / b.height) * ALTURA),
    ];
  };

  el('m-dig').addEventListener('click', () => {
    escreveAMao(false);
    texto.focus();
  });
  el('m-mao').addEventListener('click', () => escreveAMao(true));

  tela.addEventListener('pointerdown', (e) => {
    if (atual || e.button) return;
    e.preventDefault();
    try {
      tela.setPointerCapture(e.pointerId);
    } catch {
      /* sem captura, o traço só termina se sair da folha */
    }
    atual = { id: e.pointerId, traco: ponto(e) };
    tracos.push(atual.traco);
    redesenha();
  });
  tela.addEventListener('pointermove', (e) => {
    if (e.pointerId !== atual?.id) return;
    const { traco } = atual;
    const passos = e.getCoalescedEvents?.() ?? [];
    for (const c of passos.length ? passos : [e]) {
      const [a, b] = ponto(c);
      if (Math.hypot(a - traco.at(-2), b - traco.at(-1)) > 2) {
        traco.push(a, b);
        desenhaTracos(x, [traco.slice(-4)]);
      }
    }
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
