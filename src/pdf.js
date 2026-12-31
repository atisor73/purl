/* Direct offline PDF export. Chart pages are rendered losslessly at 300 dpi. */
const PurlPDF = (() => {
  'use strict';
  const encoder = new TextEncoder();
  const bytes = value => encoder.encode(value);
  const number = value => Number(value.toFixed(3));
  function unicode(value) {
    let result = 'FEFF';
    for (let i = 0; i < value.length; i++) result += value.charCodeAt(i).toString(16).padStart(4, '0');
    return `<${result}>`;
  }
  function assemble(pages, title = 'Knitting chart') {
    if (!pages.length || pages.length > 200) throw new Error('Choose a chart area that fits within 200 PDF pages.');
    const chunks = [], offsets = [0]; let length = 0;
    const append = part => { const data = typeof part === 'string' ? bytes(part) : part; chunks.push(data); length += data.byteLength; };
    const object = (id, parts) => { offsets[id] = length; append(`${id} 0 obj\n`); for (const part of parts) append(part); append('\nendobj\n'); };
    const stream = (id, dictionary, data) => object(id, [`<< ${dictionary} /Length ${data.byteLength} >>\nstream\n`, data, '\nendstream']);
    append('%PDF-1.4\n'); append(new Uint8Array([37, 226, 227, 207, 211, 10]));
    object(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
    object(2, [`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${7 + i * 3} 0 R`).join(' ')}] >>`]);
    object(3, ['<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']);
    object(4, [`<< /Title ${unicode(title)} /Creator (Purl Offline Knitting Studio) /Producer (Purl) >>`]);
    pages.forEach((page, i) => {
      const imageId = 5 + i * 3, contentId = imageId + 1, pageId = imageId + 2;
      const { width, height, pageWidth, pageHeight, drawWidth, drawHeight, data, filter } = page;
      if (![width, height, pageWidth, pageHeight, drawWidth, drawHeight].every(n => Number.isFinite(n) && n > 0)) throw new Error('Invalid PDF page dimensions.');
      if (!['FlateDecode', 'DCTDecode', null].includes(filter)) throw new Error('Invalid PDF image encoding.');
      stream(imageId, `/Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 ${filter ? '/Filter /' + filter : ''}`, data);
      const margin = page.margin ?? 36, x = (pageWidth - drawWidth) / 2, y = pageHeight - margin - drawHeight;
      const content = `q\n${number(drawWidth)} 0 0 ${number(drawHeight)} ${number(x)} ${number(y)} cm\n/Chart Do\nQ\nBT /F1 8 Tf 0.45 0.5 0.56 rg ${number(margin)} ${number(margin/2)} Td (Page ${i + 1} of ${pages.length}) Tj ET\n`;
      stream(contentId, '', bytes(content));
      object(pageId, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(pageWidth)} ${number(pageHeight)}] /Resources << /XObject << /Chart ${imageId} 0 R >> /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`]);
    });
    const start = length, count = offsets.length;
    append(`xref\n0 ${count}\n0000000000 65535 f \n`);
    for (let id = 1; id < count; id++) append(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
    append(`trailer\n<< /Size ${count} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${start}\n%%EOF\n`);
    return new Blob(chunks, { type:'application/pdf' });
  }
  async function renderPage({ svg, landscape = false, scaleLimit = Infinity, margin = 36 }) {
    const url = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
    const image = new Image(), canvas = document.createElement('canvas');
    try {
      image.src = url; await image.decode();
      const pageWidth = landscape ? 841.89 : 595.28, pageHeight = landscape ? 595.28 : 841.89;
      const dimensions = svg.match(/<svg[^>]* width="([\d.]+)" height="([\d.]+)"/);
      const sourceWidth = dimensions ? Number(dimensions[1]) : image.width, sourceHeight = dimensions ? Number(dimensions[2]) : image.height;
      const scale = Math.min((pageWidth - margin*2) / sourceWidth, (pageHeight - margin*2) / sourceHeight, scaleLimit);
      const drawWidth = sourceWidth * scale, drawHeight = sourceHeight * scale;
      const width = Math.ceil(drawWidth * 300 / 72), height = Math.ceil(drawHeight * 300 / 72);
      canvas.width = width; canvas.height = height;
      const context = canvas.getContext('2d', {willReadFrequently:true});
      context.fillStyle = '#fff'; context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);
      let data, filter;
      if (typeof CompressionStream === 'function') {
        const rgba = context.getImageData(0, 0, width, height).data;
        const rgb = new Uint8Array(width * height * 3);
        for (let source = 0, target = 0; source < rgba.length; source += 4) {
          rgb[target++] = rgba[source]; rgb[target++] = rgba[source + 1]; rgb[target++] = rgba[source + 2];
        }
        const compressed = new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'));
        data = new Uint8Array(await new Response(compressed).arrayBuffer()); filter = 'FlateDecode';
      } else {
        const jpeg = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.98));
        if (!jpeg) throw new Error('The browser could not render this PDF page.');
        data = new Uint8Array(await jpeg.arrayBuffer()); filter = 'DCTDecode';
      }
      return { width, height, pageWidth, pageHeight, drawWidth, drawHeight, margin, data, filter };
    } finally { URL.revokeObjectURL(url); canvas.width = canvas.height = 1; }
  }
  async function fromSVGPages(pages, title, progress = () => {}) {
    if (!pages.length || pages.length > 200) throw new Error('This chart needs over 200 PDF pages. Export a smaller selection or use SVG.');
    const rendered = [];
    for (let i = 0; i < pages.length; i++) {
      progress(i + 1, pages.length);
      await new Promise(resolve => requestAnimationFrame(resolve));
      rendered.push(await renderPage(pages[i]));
    }
    return assemble(rendered, title);
  }
  return { assemble, fromSVGPages };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PurlPDF;
