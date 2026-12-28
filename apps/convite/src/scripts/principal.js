import { iniciaContagem } from './contagem.js';
import { iniciaFogos } from './fogos.js';
import { iniciaMoeda } from './moeda.js';

const moeda = iniciaMoeda({ imagem: '/assets/imagens/moeda-2027.webp', espaco: 2 });
iniciaFogos({ alcance: 0.6, moeda });
iniciaContagem();
