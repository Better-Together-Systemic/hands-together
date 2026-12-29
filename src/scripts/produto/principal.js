import { apagaTudo, carregaFotos, carregaTextos, salvaFotos, salvaTextos } from './armazenamento.js';
import { CAMPOS, MAX_FOTOS } from './campos.js';
import { preparaDocumento } from './documento.js';
import { iniciaFolha } from './folha.js';
import { iniciaFogos } from '../comum/fogos.js';
import { abreImagem, ehFoto, proporcao, reduzFoto } from './fotos.js';
import { iniciaMoeda } from '../comum/moeda.js';
import { montaQuadros } from './quadros.js';
import { el } from '../comum/util.js';

const IDS = CAMPOS.map((c) => c.id);
const IDS_TEXTO = [...IDS, 'livre']; // os quadros e a folha em branco
const fotos = Object.fromEntries(IDS.map((id) => [id, []]));

montaQuadros();
const moeda = iniciaMoeda({ imagem: el('selo').src, espaco: 1.2 });
const { festa } = iniciaFogos({ alcance: 0.85, moeda });

const textos = () => Object.fromEntries(IDS_TEXTO.map((id) => [id, el(id).value]));
const preenchido = (id) => !!el(id).value.trim() || fotos[id].length > 0;
const avisa = (texto) => (el('aviso').textContent = texto);

const textosSalvos = carregaTextos();
for (const id of IDS_TEXTO) if (typeof textosSalvos[id] === 'string') el(id).value = textosSalvos[id];

/* ---------- estado da página ---------- */
const arcos = document.querySelectorAll('.anel path');
let preenchidosAntes = 0;

/* Atualiza anel e quadros; devolve true quando mais um quadro foi preenchido. */
const pinta = () => {
  let n = 0;
  IDS.forEach((id, i) => {
    const on = preenchido(id);
    n += on;
    arcos[i].classList.toggle('on', on);
    el('c-' + id).classList.toggle('on', on);
  });
  el('conta').textContent =
    n === IDS.length ? 'Este é o seu 2027!' : n ? 'Continue.\nO ano é seu.' : '2027 começa aqui.';
  const subiu = n > preenchidosAntes;
  preenchidosAntes = n;
  return subiu;
};

let confirmaExclusao = false;
const pedeExclusao = (pede) => {
  confirmaExclusao = pede;
  el('ap').textContent = pede ? 'Toque de novo para excluir tudo' : 'Excluir tudo';
};

const voltaAEditar = () => {
  el('pronto').hidden = true;
  el('ver').hidden = false;
};

const mudou = () => {
  if (pinta()) festa();
  voltaAEditar();
  pedeExclusao(false);
};

/* ---------- folha em branco ---------- */
const folha = iniciaFolha({
  aoMudar: mudou,
  aoFalhar: () => avisa('Este navegador não guarda a folha. Salve a sua imagem antes de sair.'),
});
pinta();

/* ---------- fotos ---------- */
const guardaFotos = async () => {
  const dados = Object.fromEntries(IDS.map((id) => [id, fotos[id].map((m) => m.src)]));
  if (!(await salvaFotos(dados))) avisa('Este navegador não guarda as fotos. Salve a sua imagem antes de sair.');
};

const mostraFotos = (id) => {
  const lista = fotos[id];
  const grade = el('f-' + id);
  const botao = el('b-' + id);
  grade.replaceChildren(
    ...lista.map((m, k) => {
      const caixa = document.createElement('div');
      const img = document.createElement('img');
      const tira = document.createElement('button');
      img.src = m.src;
      img.alt = 'Foto ' + (k + 1);
      tira.type = 'button';
      tira.textContent = '×';
      tira.setAttribute('aria-label', 'Tirar a foto ' + (k + 1));
      tira.addEventListener('click', () => {
        lista.splice(k, 1);
        mostraFotos(id);
        mudou();
        guardaFotos();
        botao.focus();
      });
      if (lista.length === 1) caixa.style.aspectRatio = proporcao(m);
      caixa.append(img, tira);
      return caixa;
    }),
  );
  grade.classList.toggle('uma1', lista.length === 1);
  botao.parentElement.hidden = lista.length >= MAX_FOTOS;
  botao.lastElementChild.textContent = lista.length ? 'Colocar mais fotos' : 'Colocar fotos';
};

const poeFotos = async (id, arquivos) => {
  const lista = [...arquivos].filter(ehFoto);
  if (!lista.length) return;
  const aviso = el('a-' + id);
  let ruim = false;
  let sobra = false;
  aviso.textContent = 'Colocando…';
  for (const f of lista) {
    if (fotos[id].length >= MAX_FOTOS) {
      sobra = true;
      break;
    }
    try {
      const m = await reduzFoto(f);
      if (fotos[id].length < MAX_FOTOS) fotos[id].push(m);
      else sobra = true;
    } catch {
      ruim = true;
    }
  }
  aviso.textContent = ruim
    ? 'Uma das fotos não abriu. Tente outra.'
    : sobra
      ? `Cabem ${MAX_FOTOS} fotos em cada campo.`
      : '';
  mostraFotos(id);
  mudou();
  guardaFotos();
};

for (const id of IDS) {
  const quadro = el('c-' + id);
  const seletor = el('i-' + id);
  el('b-' + id).addEventListener('click', () => seletor.click());
  seletor.addEventListener('change', () => {
    const lista = [...seletor.files];
    seletor.value = '';
    poeFotos(id, lista);
  });
  quadro.addEventListener('paste', (e) => {
    const lista = [...(e.clipboardData?.files || [])];
    if (lista.some((f) => f.type.startsWith('image/'))) {
      e.preventDefault();
      poeFotos(id, lista);
    }
  });
  quadro.addEventListener('dragover', (e) => {
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      quadro.classList.add('solta');
    }
  });
  quadro.addEventListener('dragleave', () => quadro.classList.remove('solta'));
  quadro.addEventListener('drop', (e) => {
    quadro.classList.remove('solta');
    if (e.dataTransfer.files.length) {
      e.preventDefault();
      poeFotos(id, e.dataTransfer.files);
    }
  });
}

/* ---------- textos ---------- */
document.addEventListener('input', (e) => {
  if (!IDS_TEXTO.includes(e.target.id)) return;
  mudou();
  if (!salvaTextos(textos())) avisa('Este navegador não guarda o texto. Salve a sua imagem antes de sair.');
});

/* ---------- botões finais ---------- */
let documento = null;

el('ver').addEventListener('click', async () => {
  if (!IDS.some(preenchido) && !folha.preenchida()) {
    avisa('Escreva ou coloque uma foto. O seu 2027 aparece aqui.');
    el(IDS[0]).focus();
    return;
  }
  documento = await preparaDocumento(textos(), fotos, folha.tracos());
  el('img').src = documento.imagem();
  el('pronto').hidden = false;
  el('ver').hidden = true;
  el('cp').textContent = 'Copiar o texto';
  el('tp').focus({ preventScroll: true });
  el('tp').scrollIntoView({ block: 'start' });
});

el('baixa').addEventListener('click', async () => {
  const botao = el('baixa');
  botao.disabled = true;
  botao.textContent = 'Preparando…';
  avisa('');
  try {
    const endereco = URL.createObjectURL(await documento.pdf());
    const link = document.createElement('a');
    link.href = endereco;
    link.download = 'meu-2027.pdf';
    link.click();
    setTimeout(() => URL.revokeObjectURL(endereco), 60_000);
  } catch {
    avisa('Não foi possível criar o PDF neste aparelho. Você ainda pode salvar a imagem.');
  }
  botao.disabled = false;
  botao.textContent = 'Fazer download';
});

el('ed').addEventListener('click', () => {
  voltaAEditar();
  el('mapa').scrollIntoView();
});

el('cp').addEventListener('click', async () => {
  const quadros = CAMPOS.map((c) => c.titulo + '\n' + (el(c.id).value.trim() || '-')).join('\n\n');
  const livre = el('livre').value.trim();
  const folhaLivre = livre ? '\n\nEU MEREÇO OUTRAS POSSIBILIDADES!\n' + livre : '';
  try {
    await navigator.clipboard.writeText(
      'De 2026 para 2027\nEu mereço outras possibilidades!\n\n' + quadros + folhaLivre,
    );
    el('cp').textContent = 'Copiado!';
  } catch {
    el('cp').textContent = 'A cópia falhou. Salve a imagem.';
  }
});

el('ap').addEventListener('click', async () => {
  if (!confirmaExclusao) {
    pedeExclusao(true);
    return;
  }
  for (const id of IDS) {
    el(id).value = '';
    fotos[id].length = 0;
    mostraFotos(id);
    el('a-' + id).textContent = '';
  }
  folha.esvazia();
  documento = null;
  el('img').removeAttribute('src');
  pinta();
  voltaAEditar();
  pedeExclusao(false);
  avisa(
    (await apagaTudo())
      ? 'Tudo excluído. A página é sua de novo.'
      : 'Não foi possível confirmar a exclusão. Limpe os dados deste site no navegador.',
  );
});

/* ---------- recupera as fotos salvas ---------- */
const fotosSalvas = await carregaFotos();
for (const id of IDS) {
  for (const src of fotosSalvas[id] ?? []) {
    try {
      if (fotos[id].length < MAX_FOTOS) fotos[id].push(await abreImagem(src));
    } catch {
      /* foto salva corrompida: ignora */
    }
  }
  mostraFotos(id);
}
pinta();
