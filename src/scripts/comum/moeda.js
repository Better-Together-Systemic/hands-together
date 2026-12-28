/* Moeda 3D: gira sempre; impulsiona() acelera por um instante. */
import { calmo, el } from './util.js';

const CAMADAS = 9;

export function iniciaMoeda({ imagem, espaco }) {
  const gira = el('gira');
  const borda = Array.from({ length: CAMADAS }, (_, i) => {
    const camada = document.createElement('i');
    camada.style.transform = `translateZ(${(i - 4) * espaco}px)`;
    return camada;
  });
  const face = (transform) => {
    const lado = document.createElement('span');
    const img = document.createElement('img');
    lado.className = 'face';
    lado.style.transform = transform;
    img.src = imagem;
    img.alt = '';
    lado.append(img);
    return lado;
  };
  gira.replaceChildren(
    ...borda,
    face(`translateZ(${4.5 * espaco}px)`),
    face(`rotateY(180deg) translateZ(${4.5 * espaco}px)`),
  );

  let angulo = -30;
  let velocidade = 38;
  let anterior = 0;
  const roda = (t) => {
    const d = Math.min(0.05, (t - anterior) / 1000);
    anterior = t;
    const q = Math.sin((angulo * Math.PI) / 180);
    angulo += velocidade * d * (0.5 + 1.9 * q * q);
    velocidade += (38 - velocidade) * d * 0.9;
    gira.style.transform = `rotateX(6deg) rotateY(${angulo}deg)`;
    requestAnimationFrame(roda);
  };
  if (calmo) gira.style.transform = 'rotateY(-18deg)';
  else requestAnimationFrame(roda);

  return { impulsiona: () => (velocidade = 900) };
}
