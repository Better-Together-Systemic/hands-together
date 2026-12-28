/* Tudo fica só no aparelho da pessoa: textos no localStorage, fotos no IndexedDB. Nada é enviado. */
const CHAVE = 'mapa-2027';

export function salvaTextos(textos) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(textos));
    return true;
  } catch {
    return false;
  }
}

export function carregaTextos() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE)) ?? {};
  } catch {
    return {};
  }
}

const banco = new Promise((ok, falha) => {
  try {
    const pedido = indexedDB.open(CHAVE, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore('f');
    pedido.onsuccess = () => ok(pedido.result);
    pedido.onerror = () => falha(pedido.error);
  } catch (e) {
    falha(e);
  }
});
banco.catch(() => {});

const grava = async (acao) => {
  try {
    const b = await banco;
    await new Promise((ok, falha) => {
      const t = b.transaction('f', 'readwrite');
      acao(t.objectStore('f'));
      t.oncomplete = ok;
      t.onerror = t.onabort = () => falha(t.error);
    });
    return true;
  } catch {
    return false;
  }
};

export const salvaFotos = (fotos) => grava((f) => f.put(fotos, 'fotos'));

export async function carregaFotos() {
  try {
    const b = await banco;
    return await new Promise((ok, falha) => {
      const q = b.transaction('f').objectStore('f').get('fotos');
      q.onsuccess = () => ok(q.result ?? {});
      q.onerror = () => falha(q.error);
    });
  } catch {
    return {};
  }
}

/* Devolve true só se textos e fotos foram mesmo apagados. */
export async function apagaTudo() {
  let textos = true;
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    textos = false;
  }
  return (await grava((f) => f.clear())) && textos;
}
