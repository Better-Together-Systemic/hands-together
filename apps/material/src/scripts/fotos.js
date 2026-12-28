/* Leitura e redução das fotos, sempre dentro do navegador. */
const LADO_MAXIMO = 1100;

export const ehFoto = (f) => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name);

export const proporcao = (m) => Math.min(1.6, Math.max(0.8, m.naturalWidth / m.naturalHeight));

export const abreImagem = (src) =>
  new Promise((ok, falha) => {
    const m = new Image();
    m.onload = () => ok(m);
    m.onerror = falha;
    m.src = src;
  });

const leArquivo = (arquivo) =>
  new Promise((ok, falha) => {
    const l = new FileReader();
    l.onload = () => ok(l.result);
    l.onerror = falha;
    l.readAsDataURL(arquivo);
  });

/* Redesenhar em JPEG também descarta os metadados da foto, como a localização (GPS). */
export async function reduzFoto(arquivo) {
  const m = await abreImagem(await leArquivo(arquivo));
  const k = Math.min(1, LADO_MAXIMO / Math.max(m.naturalWidth, m.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(m.naturalWidth * k));
  c.height = Math.max(1, Math.round(m.naturalHeight * k));
  const x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  x.drawImage(m, 0, 0, c.width, c.height);
  return abreImagem(c.toDataURL('image/jpeg', 0.85));
}
