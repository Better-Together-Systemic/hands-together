/* Som de página virando, criado na hora pelo navegador. A escolha de ligar ou desligar fica no aparelho. */
const CHAVE = 'ht-aulas-som';
const botoes = [];
let ligado = true;
let ctx;
try {
  ligado = localStorage.getItem(CHAVE) !== '0';
} catch {}

/* A escolha vale para todos os livros da página. */
const pinta = () => botoes.forEach((b) => b.setAttribute('aria-pressed', ligado));

export function ligaBotaoDeSom(botao) {
  botoes.push(botao);
  pinta();
  botao.addEventListener('click', () => {
    ligado = !ligado;
    pinta();
    try {
      localStorage.setItem(CHAVE, ligado ? '1' : '0');
    } catch {}
    if (ligado) tocaPagina();
  });
}

const ruido = (segundos) => {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * segundos), ctx.sampleRate);
  const dados = buffer.getChannelData(0);
  for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  return new AudioBufferSourceNode(ctx, { buffer });
};

export function tocaPagina() {
  if (!ligado) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const varia = 0.85 + Math.random() * 0.3;
    const saida = new GainNode(ctx, { gain: 0.55 });
    saida.connect(ctx.destination);

    // o papel deslizando
    const papel = ruido(0.6);
    const faixa = new BiquadFilterNode(ctx, { type: 'bandpass', Q: 0.9 });
    faixa.frequency.setValueAtTime(3200 * varia, t);
    faixa.frequency.exponentialRampToValueAtTime(1100 * varia, t + 0.45);
    const agudos = new BiquadFilterNode(ctx, { type: 'highpass', frequency: 500 });
    const volume = new GainNode(ctx, { gain: 0 });
    volume.gain.setValueAtTime(0, t);
    volume.gain.linearRampToValueAtTime(0.5, t + 0.06);
    volume.gain.linearRampToValueAtTime(0.35, t + 0.22);
    volume.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    papel.connect(faixa).connect(agudos).connect(volume).connect(saida);
    papel.start(t);

    // a página assentando
    const fim = t + 0.5;
    const toque = ruido(0.08);
    const graves = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: 1600 });
    const volume2 = new GainNode(ctx, { gain: 0 });
    volume2.gain.setValueAtTime(0, fim);
    volume2.gain.linearRampToValueAtTime(0.6, fim + 0.008);
    volume2.gain.exponentialRampToValueAtTime(0.001, fim + 0.07);
    toque.connect(graves).connect(volume2).connect(saida);
    toque.start(fim);
  } catch {
    // sem áudio no aparelho, as páginas continuam virando
  }
}
