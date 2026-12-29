/* Meu caderno da Aula 1. As respostas ficam só no aparelho da pessoa. */
import { el } from '../comum/util.js';

const CHAVE = 'bt-aula1-caderno';
const LOGO = '/assets/aulas/logo-better-together.webp';
const TITULO = 'Os três pilares que sustentam o amor';
const FRASE = '“Nenhum graveto sozinho constrói um ninho.”';
const SITUACOES = [
  'Gostos musicais diferentes',
  'Preferências alimentares diferentes',
  'Hábitos domésticos diferentes',
  'Horários de sono diferentes',
  'Necessidade de ficar sozinho',
  'Diferenças religiosas',
  'Diferenças políticas',
  'Maneiras diferentes de demonstrar afeto',
  'Preferências de lazer diferentes',
  'Divisão de tarefas domésticas',
  'Administração do dinheiro',
  'Necessidade de privacidade',
  'Convivência com familiares',
  'Compromissos profissionais',
  'Mudança de cidade',
  'Decisão sobre ter filhos',
  'Expectativas sobre intimidade sexual',
  'Gritos e humilhações',
  'Controle das amizades e da liberdade',
  'Violência ou coerção',
];
const TOTAL = SITUACOES.length;
// a partir daqui as situações falam de violência e o aviso aparece
const GRAVES = 17;
const CESTOS = [
  ['a', 'Aceito'],
  ['n', 'Negocio'],
  ['x', 'Não aceito'],
];
const ATIVIDADES = [
  {
    id: 'legado',
    titulo: 'Memória',
    sub: 'Imagine algo que você faz naturalmente.',
    perguntas: ['E você? Reconhece o quê?', 'O que você recebeu deles?'],
  },
  {
    id: 'agora',
    titulo: 'Agora eu sei!',
    perguntas: [
      'Uma dor que você carrega.',
      'O quanto isso já aconteceu no seu sistema?',
      'Agora podemos fazer diferente!',
    ],
  },
  { id: 'estou', titulo: 'Escreve como você está', perguntas: ['Como você está', 'Uma dúvida', 'Um sofrimento'] },
  {
    id: 'querer',
    titulo: 'Querer bem um ao outro',
    sub: 'Se você cuida bem de você, saberá cuidar do outro.',
    perguntas: ['O que leva desta vida?', 'Que tipo de companhia você terá perto de você?'],
  },
  {
    id: 'missao',
    titulo: 'Missão em comum',
    perguntas: ['Uma causa! Algo que o casal decida.', 'Quanto recebi dos meus pais!'],
  },
  {
    id: 'falar',
    titulo: 'Escrever antes de falar',
    sub: 'Um bom comunicador pensa antes de falar.',
    perguntas: ['Deveria ter falado', 'Falo ou não falo?', 'O amor será fortalecido ou enfraquecido?'],
  },
  { id: 'cestos', titulo: 'Lista de 20 coisas' },
  {
    id: 'ame',
    titulo: 'Se ame!',
    perguntas: ['O que eu permiti que fizessem comigo?', 'Como aplicar na vida a visão sistêmica?'],
  },
];

/* cria('p', { className: 'x' }, 'texto', outroElemento): valores vazios são ignorados */
const cria = (tag, props, ...filhos) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...filhos.flat().filter(Boolean));
  return e;
};
const botao = (className, texto, aoTocar) => {
  const b = cria('button', { type: 'button', className }, texto);
  b.addEventListener('click', () => aoTocar(b));
  return b;
};

export function montaCaderno() {
  const raiz = el('caderno');
  const corpo = cria('div', { className: 'corpo' });
  const assinatura = () =>
    cria(
      'div',
      { className: 'ass' },
      cria('img', { src: LOGO, alt: 'Better Together Systemic', width: 520, height: 217 }),
      cria('div', {}, cria('p', {}, 'Eliane Simões Cruz'), cria('p', {}, '#INDEZTerapia')),
    );
  const assinaturaDoFim = assinatura();
  raiz.append(corpo, cria('div', { className: 'pe' }, assinaturaDoFim, cria('p', { className: 'frase' }, FRASE)));

  let respostas = {};
  try {
    respostas = JSON.parse(localStorage.getItem(CHAVE)) || {};
  } catch {}
  const guarda = () => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(respostas));
    } catch {}
  };

  /* ---------- situação das respostas ---------- */
  const texto = (id) => (respostas[id] || '').trim();
  const cestoDe = (i) => respostas['g' + i];
  const separadas = () => SITUACOES.filter((_, i) => cestoDe(i)).length;
  const noCesto = (c) => SITUACOES.filter((_, i) => cestoDe(i) === c);
  const primeiraSemCesto = () => Math.max(0, SITUACOES.findIndex((_, i) => !cestoDe(i)));
  const faltam = (a) => (a.perguntas ? a.perguntas.filter((_, i) => !texto(a.id + i)).length : TOTAL - separadas());
  const comecou = (a) => faltam(a) < (a.perguntas?.length ?? TOTAL);
  const marca = (a, i) => {
    if (!faltam(a)) return '✓ feito';
    if (comecou(a)) return a.perguntas ? `falta ${faltam(a)}` : `${separadas()} de ${TOTAL}`;
    return ATIVIDADES.slice(i + 1).some(comecou) ? 'falta escrever' : '';
  };
  const linhas = (a) =>
    (a.perguntas
      ? a.perguntas.map((p, i) => [p, texto(a.id + i)])
      : CESTOS.map(([c, nome]) => [nome, noCesto(c).join(', ')])
    ).filter(([, resposta]) => resposta);

  /* ---------- telas ---------- */
  let posicao = 0;
  let revendo = false;
  let espera;

  const mostra = (id, foco = true) => {
    clearTimeout(espera);
    const atividade = ATIVIDADES.find((a) => a.id === id);
    corpo.replaceChildren(...(TELAS[id] ?? (() => telaDePerguntas(atividade)))().filter(Boolean));
    assinaturaDoFim.hidden = id === 'inicio';
    raiz.scrollTop = 0;
    if (!foco) return;
    corpo.querySelector('[tabindex]').focus({ preventScroll: true });
    // no celular o caderno rola com a página
    if (raiz.getBoundingClientRect().top < 0) raiz.scrollIntoView();
  };
  const vai = (id) => {
    if (id === 'cestos') {
      revendo = false;
      posicao = primeiraSemCesto();
    }
    mostra(id);
  };

  const titulo = (t, className = '') => cria('h3', { tabIndex: -1, className }, t);
  const voltar = () => botao('volta', '‹ Todas as atividades', () => vai('inicio'));
  const navegacao = (id) => {
    const i = ATIVIDADES.findIndex((a) => a.id === id);
    const antes = ATIVIDADES[i - 1]?.id ?? 'inicio';
    const depois = ATIVIDADES[i + 1]?.id;
    return cria(
      'div',
      { className: 'nav' },
      botao('', '‹ Voltar', () => vai(antes)),
      botao('segue', depois ? 'Próxima ›' : 'Pronto', () => vai(depois ?? 'inicio')),
    );
  };
  const cuidado = () =>
    cria('p', { className: 'cuida' }, 'Violência e coerção não devem ser tratadas como concessões conjugais.');

  const telaDePerguntas = (a) => [
    voltar(),
    titulo(a.titulo),
    a.sub && cria('p', {}, a.sub),
    ...a.perguntas.flatMap((pergunta, i) => {
      const id = a.id + i;
      const campo = cria('textarea', { id: 'cad-' + id, value: respostas[id] || '' });
      campo.addEventListener('input', () => {
        respostas[id] = campo.value;
        guarda();
      });
      return [cria('label', { htmlFor: campo.id }, pergunta), campo];
    }),
    navegacao(a.id),
  ];

  const separa = (cesto, tocado) => {
    clearTimeout(espera);
    respostas['g' + posicao] = cesto;
    guarda();
    for (const b of corpo.querySelectorAll('.cesto')) b.ariaPressed = b === tocado;
    // um instante para a pessoa ver a escolha marcada
    espera = setTimeout(() => {
      if (posicao < TOTAL - 1) posicao++;
      else {
        revendo = false;
        posicao = separadas() === TOTAL ? posicao : primeiraSemCesto();
      }
      mostra('cestos');
    }, 260);
  };

  const TELAS = {
    inicio: () => [
      cria(
        'div',
        { className: 'capa' },
        assinatura(),
        titulo('Meu caderno de atividades', 'grande'),
        cria('p', {}, TITULO),
      ),
      cria(
        'ol',
        { className: 'menu' },
        ATIVIDADES.map((a, i) => {
          const b = botao('', '', () => vai(a.id));
          b.append(cria('b', {}, String(i + 1)), cria('span', {}, a.titulo), cria('i', {}, marca(a, i)));
          return cria('li', {}, b);
        }),
      ),
      ATIVIDADES.some(comecou) && botao('cheio', 'Ver minhas respostas', () => vai('minhas')),
      cria('p', {}, 'Só você vê o que escreve aqui.'),
    ],

    cestos: () => {
      if (separadas() === TOTAL && !revendo)
        return [
          voltar(),
          titulo('Minha lista de 20 coisas'),
          ...CESTOS.flatMap(([c, nome]) => {
            const itens = noCesto(c);
            return [
              cria('h4', {}, `${nome}: ${itens.length}`),
              itens.length > 0 && cria('p', { className: 'junto' }, itens.join('. ') + '.'),
            ];
          }),
          SITUACOES.some((_, i) => i >= GRAVES && cestoDe(i) !== 'x') && cuidado(),
          botao('cheio claro', 'Mudar respostas', () => {
            revendo = true;
            posicao = 0;
            mostra('cestos');
          }),
          navegacao('cestos'),
        ];
      return [
        voltar(),
        cria('p', { className: 'conta' }, `${posicao + 1} de ${TOTAL}`),
        cria('progress', { max: TOTAL, value: posicao + 1, ariaLabel: 'Situações vistas' }),
        titulo(SITUACOES[posicao], 'situacao'),
        ...CESTOS.map(([c, nome]) => {
          const b = botao('cesto ' + c, nome, (tocado) => separa(c, tocado));
          b.ariaPressed = cestoDe(posicao) === c;
          return b;
        }),
        posicao >= GRAVES && cuidado(),
        posicao > 0 &&
          botao('volta', '‹ Situação anterior', () => {
            posicao--;
            mostra('cestos');
          }),
        navegacao('cestos'),
      ];
    },

    minhas: () => {
      const feitas = ATIVIDADES.filter(comecou);
      const aviso = cria(
        'p',
        { role: 'status' },
        'Copie e guarde nas suas notas. O celular pode apagar esta página com o tempo.',
      );
      const saida = cria('textarea', { className: 'saida', readOnly: true, hidden: true, ariaLabel: 'Texto para copiar' });
      return [
        voltar(),
        titulo('Minhas respostas'),
        botao('cheio', 'Copiar tudo', async () => {
          const tudo = [
            `Meu caderno da Aula 1\n${TITULO}`,
            feitas
              .map((a) => `${a.titulo.toUpperCase()}\n${linhas(a).map((l) => l.join('\n')).join('\n\n')}`)
              .join('\n\n\n'),
            `\nEliane Simões Cruz #INDEZTerapia\n${FRASE}`,
          ].join('\n\n');
          try {
            await navigator.clipboard.writeText(tudo);
            aviso.textContent = 'Copiado. Agora cole nas suas notas.';
          } catch {
            saida.value = tudo;
            saida.hidden = false;
            saida.select();
            aviso.textContent = 'Selecione o texto no fim da página e copie.';
          }
        }),
        aviso,
        ...(feitas.length
          ? feitas.flatMap((a) => [
              cria('h4', {}, a.titulo),
              ...linhas(a).flatMap(([p, r]) => [
                cria('p', { className: 'pergunta' }, p),
                cria('p', { className: 'resposta' }, r),
              ]),
            ])
          : [cria('p', {}, 'Você ainda não escreveu.')]),
        saida,
        botao('cheio claro', 'Apagar tudo', (b) => {
          if (!b.dataset.confirma) {
            b.dataset.confirma = '1';
            b.textContent = 'Toque de novo para apagar';
            return;
          }
          respostas = {};
          guarda();
          vai('inicio');
        }),
      ];
    },
  };

  mostra('inicio', false);
}
