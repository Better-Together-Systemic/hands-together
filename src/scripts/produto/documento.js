/*
 * Desenha o "meu 2027". O mesmo motor gera a imagem da tela (uma página que cresce com o conteúdo)
 * e o PDF (páginas A4, com cabeçalho e rodapé em todas).
 */
import { CAMPOS } from './campos.js';
import { desenhaTracos, LARGURA, MARGEM, PAUTA } from './folha.js';
import { proporcao } from './fotos.js';
import { montaPdf } from './pdf.js';
import { el } from '../comum/util.js';

const FRASE = 'Eu mereço outras possibilidades!';

/* medidas, em pixels de uma página com 1240 de largura */
const W = 1240;
const ALTURA_A4 = 1754;
const ESCALA_PDF = 2; // cerca de 300 pontos por polegada
const M = 60; // margem
const G = 32; // espaço entre cartões
const P = 32; // respiro interno
const CW = (W - 2 * M - G) / 2;
const LARGO = W - 2 * M;
const LF = CW - 2 * P; // largura útil de um quadro
const GF = 14; // espaço entre fotos
const TOPO = 390; // fim do cabeçalho
const RODAPE = 180;
const LINHA = 43;
const LINHA_FOLHA = 54;
const RAIO = 24;
const ESCALA_FOLHA = LARGO / LARGURA;
const X_MARGEM = M + MARGEM * ESCALA_FOLHA;

const SERIFA = '"Playfair Display",Georgia,serif';
const SEM_SERIFA = 'Mulish,sans-serif';
const FONTE_TEXTO = '500 30px ' + SEM_SERIFA;
const FONTE_PERGUNTA = '500 26px ' + SEM_SERIFA;
const VINHO = '#5c0f24';
const OURO = '#74470a';
const TINTA = '#2e1219';

const escreve = (x, texto, X, Y, fonte, cor) => {
  x.font = fonte;
  x.fillStyle = cor;
  x.fillText(texto, X, Y);
};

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

const cartao = (x, X, Y, largura, altura, pinta) => {
  x.save();
  x.beginPath();
  x.roundRect(X, Y, largura, altura, RAIO);
  x.clip();
  x.fillStyle = '#fff';
  x.fillRect(X, Y, largura, altura);
  pinta();
  x.restore();
  x.strokeStyle = '#e3cf9f';
  x.lineWidth = 3;
  x.beginPath();
  x.roundRect(X, Y, largura, altura, RAIO);
  x.stroke();
};

/* ---------- partes fixas da página ---------- */
const desenhaFundo = (x, H) => {
  x.fillStyle = degrade(x.createRadialGradient(W - M - 150, 190, 60, W - M - 150, 190, 900), [
    [0, '#fff'],
    [0.2, '#fff'],
    [0.5, '#fff6dd'],
    [1, '#fce9b8'],
  ]);
  x.fillRect(0, 0, W, H);
};

const desenhaCabecalho = (x) => {
  escreve(x, 'De 2026', M, 125, '700 66px ' + SERIFA, VINHO);
  escreve(x, 'para 2027', M, 200, '700 66px ' + SERIFA, VINHO);
  escreve(x, FRASE, M, 262, '700 38px ' + SERIFA, OURO);
  const selo = el('selo');
  if (selo.naturalWidth) x.drawImage(selo, W - M - 300, 40, 300, 300);
};

const desenhaInstagram = (x, X, Y, lado) => {
  const u = lado / 24;
  x.strokeStyle = x.fillStyle = OURO;
  x.lineWidth = 1.7 * u;
  x.beginPath();
  x.roundRect(X + 3 * u, Y + 3 * u, 18 * u, 18 * u, 5.2 * u);
  x.stroke();
  x.beginPath();
  x.arc(X + 12 * u, Y + 12 * u, 4.2 * u, 0, 7);
  x.stroke();
  x.beginPath();
  x.arc(X + 17 * u, Y + 7 * u, 1.2 * u, 0, 7);
  x.fill();
};

const ASSINATURAS = [
  {
    nome: 'Eliane Simões Cruz',
    marca: 'Indez Terapia©',
    frase: ' · Nenhum graveto sozinho constrói um ninho.',
    instagram: 'elianesimoescruz',
    centro: M + 345,
  },
  {
    nome: 'Liliana Pinheiro da Rosa',
    marca: 'VIS Method©',
    frase: ' · Vidas importam sim.',
    instagram: 'lilipdarosa',
    centro: W - M - 205,
  },
];

/* O mesmo rodapé do site. Devolve as áreas dos links, para o PDF. */
const desenhaRodape = (x, H) => {
  const topo = H - RODAPE;
  x.fillStyle = '#fdf0cf';
  x.fillRect(0, topo, W, RODAPE);
  return ASSINATURAS.map(({ nome, marca, frase, instagram, centro }) => {
    const negrito = '800 23px ' + SEM_SERIFA;
    const normal = '500 23px ' + SEM_SERIFA;
    const largura = (texto, fonte) => {
      x.font = fonte;
      return x.measureText(texto).width;
    };
    escreve(x, nome, centro - largura(nome, '700 32px ' + SERIFA) / 2, topo + 62, '700 32px ' + SERIFA, VINHO);
    const larguraMarca = largura(marca, negrito);
    const esquerda = centro - (larguraMarca + largura(frase, normal)) / 2;
    escreve(x, marca, esquerda, topo + 102, negrito, OURO);
    escreve(x, frase, esquerda + larguraMarca, topo + 102, normal, TINTA);

    const arroba = '@' + instagram;
    const fonte = '700 22px ' + SEM_SERIFA;
    const icone = 26;
    const total = icone + 8 + largura(arroba, fonte);
    const X = centro - total / 2;
    desenhaInstagram(x, X, topo + 125, icone);
    escreve(x, arroba, X + icone + 8, topo + 146, fonte, OURO);
    return { url: 'https://www.instagram.com/' + instagram, x: X - 8, y: topo + 116, largura: total + 16, altura: 44 };
  });
};

/* ---------- conteúdo em blocos: { altura, desenha(x, X, Y) } ---------- */
const soma = (blocos) => blocos.reduce((s, b) => s + b.altura, 0);

const desenhaFoto = (x, m, X, Y, w, h) => {
  const e = Math.max(w / m.naturalWidth, h / m.naturalHeight);
  const sw = w / e;
  const sh = h / e;
  x.save();
  x.beginPath();
  x.roundRect(X, Y, w, h, 16);
  x.clip();
  x.drawImage(m, (m.naturalWidth - sw) / 2, (m.naturalHeight - sh) * 0.25, sw, sh, X, Y, w, h);
  x.restore();
};

const blocosDoQuadro = (x, texto, fotos) => {
  x.font = FONTE_TEXTO;
  const blocos = (texto ? quebraLinhas(x, texto, LF) : []).map((l) => ({
    altura: LINHA,
    desenha: (c, X, Y) => escreve(c, l, X + P, Y + 36, FONTE_TEXTO, TINTA),
  }));
  const antes = blocos.length ? 26 : 10;
  const [w, h] = fotos.length === 1 ? [LF, LF / proporcao(fotos[0])] : [(LF - GF) / 2, (LF - GF) / 2];
  for (let i = 0; i < fotos.length; i += 2) {
    const espaco = i ? GF : antes;
    blocos.push({
      altura: espaco + h,
      desenha: (c, X, Y) =>
        fotos.slice(i, i + 2).forEach((m, k) => desenhaFoto(c, m, X + P + k * (w + GF), Y + espaco, w, h)),
    });
  }
  return blocos;
};

const linhaDaPauta = (x, Y) => {
  x.fillStyle = '#eadfcb';
  x.fillRect(M, Y, LARGO, 2);
};

/* alturaMaxima: o desenho não se divide entre páginas; se não couber em uma, diminui */
const blocosDaFolha = (x, texto, tracos, alturaMaxima) => {
  const xTexto = X_MARGEM + 24;
  x.font = FONTE_TEXTO;
  const blocos = (texto ? quebraLinhas(x, texto, W - M - P - xTexto) : []).map((l) => ({
    altura: LINHA_FOLHA,
    desenha: (c, _, Y) => {
      linhaDaPauta(c, Y + LINHA_FOLHA - 2);
      escreve(c, l, xTexto, Y + 41, FONTE_TEXTO, TINTA);
    },
  }));
  if (tracos.length) {
    /* só a parte usada da folha, em linhas inteiras */
    let menor = Infinity;
    let maior = 0;
    for (const t of tracos) {
      for (let i = 1; i < t.length; i += 2) {
        menor = Math.min(menor, t[i]);
        maior = Math.max(maior, t[i]);
      }
    }
    const de = Math.floor(Math.max(0, menor - 6) / PAUTA) * PAUTA;
    const ate = Math.ceil((maior + 6) / PAUTA) * PAUTA;
    const escala = Math.min(ESCALA_FOLHA, alturaMaxima / (ate - de));
    const altura = (ate - de) * escala;
    blocos.push({
      altura,
      desenha: (c, _, Y) => {
        for (let y = PAUTA; y <= ate - de; y += PAUTA) linhaDaPauta(c, Y + y * escala - 2);
        desenhaTracos(c, tracos, escala, X_MARGEM - MARGEM * escala, Y - de * escala);
      },
    });
  }
  return blocos;
};

/* ---------- faixas: linhas de cartões que podem continuar na página seguinte ---------- */
const FIM_CARTAO = 40;

const faixaDeQuadros = (x, campos, textos, fotos) => {
  x.font = FONTE_PERGUNTA;
  const perguntas = campos.map((c) => quebraLinhas(x, c.pergunta, LF));
  return {
    topo: 90 + Math.max(...perguntas.map((q) => q.length)) * 34 + 22,
    topoContinua: 96,
    minimo: 250,
    antes: 20,
    colunas: campos.map((c) => blocosDoQuadro(x, textos[c.id].trim(), fotos[c.id])),
    desenha: (c, i, Y, topo, altura, continua, blocos) => {
      const X = M + i * (CW + G);
      cartao(c, X, Y, CW, altura, () => {
        c.fillStyle = degrade(c.createLinearGradient(X, Y, X + CW, Y + topo), [
          [0, '#fff'],
          [0.5, '#fff8e4'],
          [1, '#fbe3a4'],
        ]);
        c.fillRect(X, Y, CW, topo);
        escreve(c, campos[i].titulo, X + P, Y + 62, '700 44px ' + SERIFA, VINHO);
        if (continua) {
          c.textAlign = 'right';
          escreve(c, 'continuação', X + CW - P, Y + 60, FONTE_PERGUNTA, OURO);
          c.textAlign = 'left';
        } else perguntas[i].forEach((l, k) => escreve(c, l, X + P, Y + 106 + k * 34, FONTE_PERGUNTA, VINHO));
        blocos(X, Y + topo + 20);
      });
    },
  };
};

const TOPO_FOLHA = 104;
const faixaDaFolha = (x, texto, tracos, limite) => ({
  topo: TOPO_FOLHA,
  topoContinua: TOPO_FOLHA,
  minimo: 0,
  antes: 0,
  colunas: [blocosDaFolha(x, texto, tracos, limite - TOPO - TOPO_FOLHA - FIM_CARTAO)],
  desenha: (c, _, Y, topo, altura, continua, blocos) =>
    cartao(c, M, Y, LARGO, altura, () => {
      escreve(c, FRASE, M + P, Y + 66, '700 40px ' + SERIFA, VINHO);
      linhaDaPauta(c, Y + topo - 2);
      c.fillStyle = 'rgba(176,58,87,.35)';
      c.fillRect(X_MARGEM, Y + topo, 2, altura - topo);
      blocos(M, Y + topo);
    }),
});

/* Separa os blocos que cabem no espaço dos que ficam para depois. */
const reparte = (blocos, espaco) => {
  let n = 0;
  let usado = 0;
  while (n < blocos.length && usado + blocos[n].altura <= espaco) usado += blocos[n++].altura;
  return [blocos.slice(0, n), blocos.slice(n)];
};

/* Devolve as páginas: { fim, desenhos: [(x) => void] }. */
const pagina = (faixas, limite) => {
  const paginas = [{ fim: TOPO, desenhos: [] }];
  const cheia = limite - TOPO;
  let y = TOPO;
  const novaPagina = () => {
    paginas.push({ fim: TOPO, desenhos: [] });
    y = TOPO;
  };
  const poe = (faixa, colunas, topo, altura, continua) => {
    const Y = y;
    colunas.forEach((blocos, i) => {
      if (continua && !blocos.length) return;
      paginas.at(-1).desenhos.push((x) =>
        faixa.desenha(x, i, Y, topo, altura, continua, (X, inicio) => {
          let yb = inicio;
          for (const b of blocos) {
            b.desenha(x, X, yb);
            yb += b.altura;
          }
        }),
      );
    });
    paginas.at(-1).fim = Y + altura;
    y = Y + altura + G;
  };

  for (const faixa of faixas) {
    let resto = faixa.colunas;
    let continua = false;
    for (;;) {
      const topo = continua ? faixa.topoContinua : faixa.topo;
      const fixo = topo + faixa.antes + FIM_CARTAO;
      const altura = Math.max(continua ? 0 : topo + faixa.minimo, fixo + Math.max(...resto.map(soma)));
      const livre = limite - y;
      if (altura <= livre) {
        poe(faixa, resto, topo, altura, continua);
        break;
      }
      const comeco = y === TOPO;
      const partes = resto.map((b) => reparte(b, livre - fixo));
      const nadaCabe = partes.every(([cabe]) => !cabe.length);
      if (!comeco && (altura <= cheia || livre < 500 || nadaCabe)) {
        novaPagina();
        continue;
      }
      if (nadaCabe) throw new Error('Um bloco é maior do que a página.');
      poe(
        faixa,
        partes.map(([cabe]) => cabe),
        topo,
        livre,
        continua,
      );
      resto = partes.map(([, sobra]) => sobra);
      continua = true;
      novaPagina();
    }
  }
  return paginas;
};

const desenhaPagina = (cv, { desenhos }, H, escala) => {
  cv.width = W * escala;
  cv.height = Math.round(H * escala);
  const x = cv.getContext('2d');
  x.scale(escala, escala);
  desenhaFundo(x, H);
  desenhaCabecalho(x);
  for (const d of desenhos) d(x);
  return desenhaRodape(x, H);
};

/* textos: { id: string, livre: string }, fotos: { id: HTMLImageElement[] }, tracos: ver folha.js */
export async function preparaDocumento(textos, fotos, tracos) {
  try {
    const fontes = ['700 60px "Playfair Display"', '500 30px Mulish', '800 30px Mulish'];
    await Promise.all(fontes.map((f) => document.fonts.load(f, 'ção')));
    await el('selo').decode();
  } catch {
    /* sem a fonte ou o selo, o documento ainda sai com o que houver */
  }

  const monta = (limite) => {
    const x = document.createElement('canvas').getContext('2d');
    const livre = textos.livre.trim();
    const faixas = [CAMPOS.slice(0, 2), CAMPOS.slice(2)].map((c) => faixaDeQuadros(x, c, textos, fotos));
    if (livre || tracos.length) faixas.push(faixaDaFolha(x, livre, tracos, limite));
    return pagina(faixas, limite);
  };

  return {
    imagem() {
      const [unica] = monta(Infinity);
      const cv = document.createElement('canvas');
      desenhaPagina(cv, unica, unica.fim + 44 + RODAPE, 1);
      return cv.toDataURL('image/jpeg', 0.92);
    },
    async pdf() {
      const paginas = [];
      const cv = document.createElement('canvas');
      for (const p of monta(ALTURA_A4 - RODAPE - 36)) {
        const links = desenhaPagina(cv, p, ALTURA_A4, ESCALA_PDF);
        const blob = await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', 0.9));
        if (!blob) throw new Error('A página não pôde ser desenhada.');
        const jpeg = new Uint8Array(await blob.arrayBuffer());
        paginas.push({ jpeg, largura: cv.width, altura: cv.height, escala: ESCALA_PDF, links });
      }
      return montaPdf(paginas, 'De 2026 para 2027: ' + FRASE);
    },
  };
}
