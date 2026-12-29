/* Desenha o mapa preenchido em uma imagem; a altura cresce com o conteúdo. */
import { CAMPOS } from './campos.js';
import { desenhaTracos, LARGURA } from './folha.js';
import { proporcao } from './fotos.js';
import { el } from '../comum/util.js';

const quebraLinhas = (x, texto, largura) => {
  const linhas = [];
  for (const paragrafo of texto.split('\n')) {
    let l = '';
    for (let p of paragrafo.split(/\s+/)) {
      while (x.measureText(p).width > largura) {
        let k = p.length;
        while (k > 1 && x.measureText(p.slice(0, k)).width > largura) k--;
        if (l) {
          linhas.push(l);
          l = '';
        }
        linhas.push(p.slice(0, k));
        p = p.slice(k);
      }
      const s = l ? l + ' ' + p : p;
      if (x.measureText(s).width > largura) {
        linhas.push(l);
        l = p;
      } else l = s;
    }
    linhas.push(l);
  }
  return linhas;
};

const degrade = (g, paradas) => {
  for (const [pos, cor] of paradas) g.addColorStop(pos, cor);
  return g;
};

/* textos: { id: string, livre: string }, fotos: { id: HTMLImageElement[] }, tracos: ver folha.js */
export async function desenhaImagem(textos, fotos, tracos) {
  const selo = el('selo');
  try {
    await Promise.all(
      ['700 60px "Playfair Display"', '500 30px Mulish', '800 30px Mulish'].map((f) => document.fonts.load(f, 'ção')),
    );
    await selo.decode();
  } catch {
    /* sem a fonte ou o selo, a imagem ainda sai com o que houver */
  }

  const W = 1240;
  const M = 60;
  const G = 32;
  const CW = (W - 2 * M - G) / 2;
  const P = 32;
  const cv = document.createElement('canvas');
  const x = cv.getContext('2d');
  const S = '"Playfair Display",Georgia,serif';
  const B = 'Mulish,sans-serif';
  const fonteTexto = '500 30px ' + B;
  const fontePergunta = '500 26px ' + B;

  const C = CAMPOS.map(({ id, titulo, pergunta }) => {
    const texto = textos[id].trim();
    x.font = fonteTexto;
    const linhas = texto ? quebraLinhas(x, texto, CW - 2 * P) : [];
    x.font = fontePergunta;
    return { titulo, linhas, perguntas: quebraLinhas(x, pergunta, CW - 2 * P), fotos: fotos[id] };
  });

  /* medidas */
  const LF = CW - 2 * P;
  const GF = 14;
  const topo = (j) => 90 + Math.max(C[j].perguntas.length, C[j + 1].perguntas.length) * 34 + 22;
  const celula = (f) => (f.length === 1 ? [LF, LF / proporcao(f[0])] : [(LF - GF) / 2, (LF - GF) / 2]);
  const altFotos = (f) => (f.length ? celula(f)[1] * (f.length > 2 ? 2 : 1) + (f.length > 2 ? GF : 0) : 0);
  const altTexto = (i) => C[i].linhas.length * 43;
  const corpo = (i) => altTexto(i) + altFotos(C[i].fotos) + (altTexto(i) && C[i].fotos.length ? 20 : 0) + 66;
  const alt = (j) => topo(j) + Math.max(250, corpo(j), corpo(j + 1));
  const y0 = 390;

  /* folha em branco: só aparece se tiver conteúdo; o desenho é cortado na altura usada */
  const LL = W - 2 * M - 2 * P;
  const escala = LL / LARGURA;
  x.font = fonteTexto;
  const livre = textos.livre.trim();
  const linhasLivre = livre ? quebraLinhas(x, livre, LL) : [];
  let menorY = Infinity;
  let maiorY = -Infinity;
  for (const t of tracos) {
    for (let i = 1; i < t.length; i += 2) {
      menorY = Math.min(menorY, t[i]);
      maiorY = Math.max(maiorY, t[i]);
    }
  }
  menorY -= 12;
  const altTracos = tracos.length ? (maiorY - menorY + 12) * escala : 0;
  const altLivre = linhasLivre.length * 43 + (linhasLivre.length && altTracos ? 20 : 0);
  const altFolha = altLivre || altTracos ? 112 + altLivre + altTracos + 40 : 0;
  const yFolha = y0 + alt(0) + G + alt(2) + G;
  const H = yFolha - G + (altFolha ? altFolha + G : 0) + 176;

  cv.width = W;
  cv.height = H;
  x.textBaseline = 'alphabetic';

  /* fundo e título */
  x.fillStyle = degrade(x.createRadialGradient(W - M - 150, 190, 60, W - M - 150, 190, 900), [
    [0, '#fff'],
    [0.2, '#fff'],
    [0.5, '#fff6dd'],
    [1, '#fce9b8'],
  ]);
  x.fillRect(0, 0, W, H);
  x.fillStyle = '#5c0f24';
  x.font = '700 66px ' + S;
  x.fillText('De 2026', M, 125);
  x.fillText('para 2027', M, 200);
  x.fillStyle = '#74470a';
  x.font = '700 38px ' + S;
  x.fillText('Eu quero outras possibilidades!', M, 262);
  if (selo.naturalWidth) x.drawImage(selo, W - M - 300, 40, 300, 300);

  /* quadros */
  C.forEach((c, i) => {
    const j = i & 2;
    const X = M + (i & 1) * (CW + G);
    const Y = y0 + (j ? alt(0) + G : 0);
    const h = alt(j);
    const t = topo(j);

    x.save();
    x.beginPath();
    x.roundRect(X, Y, CW, h, 24);
    x.clip();
    x.fillStyle = '#fff';
    x.fillRect(X, Y, CW, h);
    x.fillStyle = degrade(x.createLinearGradient(X, Y, X + CW, Y + t), [
      [0, '#fff'],
      [0.5, '#fff8e4'],
      [1, '#fbe3a4'],
    ]);
    x.fillRect(X, Y, CW, t);
    x.restore();

    x.strokeStyle = '#e3cf9f';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(X, Y, CW, h, 24);
    x.stroke();

    x.fillStyle = '#5c0f24';
    x.font = '700 44px ' + S;
    x.fillText(c.titulo, X + P, Y + 62);
    x.font = fontePergunta;
    c.perguntas.forEach((l, k) => x.fillText(l, X + P, Y + 106 + k * 34));
    x.fillStyle = '#2e1219';
    x.font = fonteTexto;
    c.linhas.forEach((l, k) => x.fillText(l, X + P, Y + t + 56 + k * 43));

    const [lw, lh] = celula(c.fotos);
    const y1 = Y + t + (altTexto(i) ? altTexto(i) + 46 : 30);
    c.fotos.forEach((m, k) => {
      const fx = X + P + (k & 1) * (lw + GF);
      const fy = y1 + (k >> 1) * (lh + GF);
      const e = Math.max(lw / m.naturalWidth, lh / m.naturalHeight);
      const sw = lw / e;
      const sh = lh / e;
      x.save();
      x.beginPath();
      x.roundRect(fx, fy, lw, lh, 16);
      x.clip();
      x.drawImage(m, (m.naturalWidth - sw) / 2, (m.naturalHeight - sh) * 0.25, sw, sh, fx, fy, lw, lh);
      x.restore();
    });
  });

  /* folha em branco */
  if (altFolha) {
    x.fillStyle = '#fff';
    x.strokeStyle = '#e3cf9f';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(M, yFolha, W - 2 * M, altFolha, 24);
    x.fill();
    x.stroke();
    x.fillStyle = '#5c0f24';
    x.font = '700 40px ' + S;
    x.fillText('Eu quero outras possibilidades!', M + P, yFolha + 66);
    x.fillStyle = '#2e1219';
    x.font = fonteTexto;
    linhasLivre.forEach((l, k) => x.fillText(l, M + P, yFolha + 126 + k * 43));
    if (altTracos) desenhaTracos(x, tracos, escala, M + P, yFolha + 100 + altLivre - menorY * escala);
  }

  /* assinaturas */
  x.textAlign = 'center';
  for (const [nome, frase, cxTexto] of [
    ['Eliane Simões Cruz', 'Indez Terapia© · Nenhum graveto sozinho constrói um ninho.', M + 330],
    ['Liliana Pinheiro da Rosa', 'VIS Method© · Vidas importam sim.', W - M - 196],
  ]) {
    x.fillStyle = '#5c0f24';
    x.font = '700 32px ' + S;
    x.fillText(nome, cxTexto, H - 98);
    x.fillStyle = '#2e1219';
    x.font = '500 23px ' + B;
    x.fillText(frase, cxTexto, H - 56);
  }
  return cv.toDataURL('image/jpeg', 0.92);
}
