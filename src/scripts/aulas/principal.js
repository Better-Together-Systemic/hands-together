import { el } from '../comum/util.js';
import { PAGINAS as AULA_1 } from './aula-1.js';
import { PAGINAS as AULA_2 } from './aula-2.js';
import { montaCaderno } from './caderno.js';
import { montaLivro } from './livro.js';

montaLivro(el('livro-1'), AULA_1);
montaCaderno();
montaLivro(el('livro-2'), AULA_2);
