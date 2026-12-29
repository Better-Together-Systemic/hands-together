/* Monta um PDF A4 com uma imagem JPEG por página, sem biblioteca externa e sem enviar nada. */
const A4 = [595.28, 841.89]; // em pontos
const bytes = (texto) => new TextEncoder().encode(texto);
const textoPdf = (t) =>
  `<FEFF${Array.from({ length: t.length }, (_, i) => t.charCodeAt(i).toString(16).padStart(4, '0')).join('')}>`;

/* links: áreas clicáveis, medidas em pixels da página antes de aplicar a escala da imagem */
const anotacoes = (links, porPixel, alturaPagina) =>
  links
    .map(({ url, x, y, largura, altura }) => {
      const area = [
        x * porPixel,
        alturaPagina - (y + altura) * porPixel,
        (x + largura) * porPixel,
        alturaPagina - y * porPixel,
      ];
      return `<< /Type /Annot /Subtype /Link /Rect [${area.map((v) => v.toFixed(2)).join(' ')}] /Border [0 0 0] /A << /S /URI /URI (${url}) >> >>`;
    })
    .join(' ');

/* paginas: [{ jpeg: Uint8Array, largura, altura, escala, links }] */
export function montaPdf(paginas, titulo) {
  const partes = [];
  const inicio = [];
  let tamanho = 0;
  const poe = (parte) => {
    const b = typeof parte === 'string' ? bytes(parte) : parte;
    partes.push(b);
    tamanho += b.length;
  };
  const objeto = (n, dicionario, corpo) => {
    inicio[n] = tamanho;
    poe(`${n} 0 obj\n${dicionario}\n`);
    if (corpo) {
      poe('stream\n');
      poe(corpo);
      poe('\nendstream\n');
    }
    poe('endobj\n');
  };

  const [L, A] = A4;
  const pagina = (i) => 4 + i * 3; // cada página usa três objetos: página, conteúdo e imagem
  poe('%PDF-1.4\n');
  poe(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // avisa que o arquivo é binário
  objeto(1, '<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>');
  objeto(
    2,
    `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => `${pagina(i)} 0 R`).join(' ')}] >>`,
  );
  objeto(3, `<< /Title ${textoPdf(titulo)} >>`);
  paginas.forEach(({ jpeg, largura, altura, escala, links }, i) => {
    const n = pagina(i);
    const conteudo = bytes(`q ${L} 0 0 ${A} 0 0 cm /Im Do Q`);
    objeto(
      n,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${L} ${A}] /Contents ${n + 1} 0 R /Annots [${anotacoes(links, (L * escala) / largura, A)}] /Resources << /XObject << /Im ${n + 2} 0 R >> >> >>`,
    );
    objeto(n + 1, `<< /Length ${conteudo.length} >>`, conteudo);
    objeto(
      n + 2,
      `<< /Type /XObject /Subtype /Image /Width ${largura} /Height ${altura} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`,
      jpeg,
    );
  });

  const tabela = tamanho;
  const total = inicio.length;
  poe(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let n = 1; n < total; n++) poe(`${String(inicio[n]).padStart(10, '0')} 00000 n \n`);
  poe(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${tabela}\n%%EOF\n`);
  return new Blob(partes, { type: 'application/pdf' });
}
