/* Monta na página os quatro quadros de campos.js. */
import { CAMPOS } from './campos.js';
import { el } from '../comum/util.js';

const cria = (tag, props = {}, ...filhos) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
};

const iconeFoto = () => {
  const svg = (tag, attrs) => {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    return n;
  };
  const icone = svg('svg', { viewBox: '0 0 32 28', 'aria-hidden': 'true' });
  icone.append(
    svg('rect', { x: 2, y: 3, width: 28, height: 22, rx: 4 }),
    svg('circle', { cx: 11, cy: 10.5, r: 2.5 }),
    svg('path', { d: 'M4 22l8-7 5 4.5 5-6.5 7 7' }),
  );
  return icone;
};

const quadro = ({ id, titulo, pergunta }) => {
  const texto = cria('textarea', { id, placeholder: `Em 2027, eu quero ${id}…` });
  texto.setAttribute('aria-describedby', `p-${id}`);
  const arquivo = cria('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, id: `i-${id}` });
  arquivo.setAttribute('aria-label', `Fotos de ${titulo}`);
  const aviso = cria('p', { className: 'avf', id: `a-${id}` });
  aviso.setAttribute('role', 'status');

  return cria(
    'article',
    { className: 'c', id: `c-${id}` },
    cria(
      'header',
      {},
      cria('h2', {}, cria('label', { htmlFor: id, textContent: titulo })),
      cria('p', { id: `p-${id}`, textContent: pergunta }),
    ),
    texto,
    cria('div', { className: 'fts', id: `f-${id}` }),
    cria(
      'div',
      { className: 'mais' },
      cria('button', { type: 'button', id: `b-${id}` }, iconeFoto(), cria('span', { textContent: 'Colocar fotos' })),
      arquivo,
    ),
    aviso,
  );
};

export const montaQuadros = () => el('mapa').append(...CAMPOS.map(quadro));
