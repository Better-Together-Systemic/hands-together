/* Fogos e brilhos no canvas de fundo. Devolve festa(), a explosão em volta da moeda. */
import { calmo, el } from './util.js';

const CORES = ['#b9780f', '#cf9420', '#b03a57', '#d2657c', '#fff'];

/* alcance: fração da altura do fundo em que os fogos podem estourar */
export function iniciaFogos({ alcance, moeda }) {
  const cv = el('fogos');
  const cx = cv.getContext('2d');
  let particulas = [];
  let W = 0;
  let H = 0;
  let proximo = 600;
  let visivel = true;

  new ResizeObserver(() => {
    const k = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth;
    H = cv.clientHeight;
    cv.width = W * k;
    cv.height = H * k;
    cx.setTransform(k, 0, 0, k, 0, 0);
  }).observe(cv);

  const estoura = (x, y, n = 60, forca = 1, raio = 0) => {
    const cor = CORES[(Math.random() * CORES.length) | 0];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      const v = (1.5 + Math.random() * 2.1) * forca;
      particulas.push({
        x: x + Math.cos(a) * raio,
        y: y + Math.sin(a) * raio,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        vida: 1,
        cor,
      });
    }
  };

  const centroDaMoeda = () => {
    const a = cv.getBoundingClientRect();
    const b = el('moeda').getBoundingClientRect();
    return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, largura: b.width, altura: b.height };
  };

  const estrelas = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 5 + Math.random() * 11,
    fase: Math.random() * 6.3,
    cor: i % 3 ? '#fff' : '#e2a72e',
  }));

  const desenhaEstrelas = (t) => {
    for (const e of estrelas) {
      const k = Math.max(0, Math.sin(t / 900 + e.fase)) * e.r;
      const x = e.x * W;
      const y = e.y * H;
      cx.globalAlpha = 0.95;
      cx.fillStyle = e.cor;
      cx.beginPath();
      cx.moveTo(x, y - k);
      cx.quadraticCurveTo(x, y, x + k, y);
      cx.quadraticCurveTo(x, y, x, y + k);
      cx.quadraticCurveTo(x, y, x - k, y);
      cx.quadraticCurveTo(x, y, x, y - k);
      cx.fill();
    }
  };

  /* procura um ponto livre, longe da moeda */
  const estouraLongeDaMoeda = () => {
    const m = centroDaMoeda();
    for (let k = 0; k < 11; k++) {
      const x = W * (0.04 + Math.random() * 0.92);
      const y = H * (0.05 + Math.random() * alcance);
      if (Math.hypot(x - m.x, y - m.y) > m.largura * 0.5 + 70) {
        estoura(x, y);
        return;
      }
    }
  };

  const desenhaParticulas = () => {
    particulas = particulas.filter((p) => p.vida > 0);
    cx.lineWidth = 3;
    cx.lineCap = 'round';
    for (const p of particulas) {
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.982;
      p.vy = p.vy * 0.982 + 0.034;
      p.vida -= 0.0085;
      cx.globalAlpha = Math.max(0, p.vida) * 0.85;
      cx.strokeStyle = p.cor;
      cx.beginPath();
      cx.moveTo(p.x, p.y);
      cx.lineTo(p.x - p.vx * 4, p.y - p.vy * 4);
      cx.stroke();
    }
    cx.globalAlpha = 1;
  };

  const quadro = (t) => {
    if (visivel) {
      cx.clearRect(0, 0, W, H);
      desenhaEstrelas(t);
      if (t > proximo) {
        estouraLongeDaMoeda();
        proximo = t + 650 + Math.random() * 750;
      }
      desenhaParticulas();
    }
    requestAnimationFrame(quadro);
  };

  if (!calmo) {
    requestAnimationFrame(quadro);
    new IntersectionObserver((e) => (visivel = e[0].isIntersecting)).observe(cv);
  }

  const festa = () => {
    if (calmo) return;
    moeda.impulsiona();
    const { x, y, largura, altura } = centroDaMoeda();
    estoura(x, y, 90, 1.7, altura * 0.55);
    estoura(x, y, 60, 1.1, altura * 0.55);
    setTimeout(() => estoura(x - largura * 0.6, y - altura * 0.3), 260);
    setTimeout(() => estoura(x + largura * 0.5, y - altura * 0.35), 460);
  };
  el('moeda').addEventListener('click', festa);
  return { festa };
}
