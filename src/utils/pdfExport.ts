import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export async function exportElementToA4Pdf(
  element: HTMLElement,
  fileName: string
): Promise<void> {
  // Ensure fonts are ready before capturing
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const dataUrl = await toPng(element, {
    quality: 1.0,
    pixelRatio: 2,
    backgroundColor: '#FFFFFF',
    cacheBust: false,
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Falha ao processar imagem do orçamento.'));
    img.src = dataUrl;
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;
  const imgWidthMm = pageWidthMm;
  const imgHeightMm = (img.height * imgWidthMm) / img.width;

  let heightLeft = imgHeightMm;
  let position = 0;

  pdf.addImage(dataUrl, 'PNG', 0, position, imgWidthMm, imgHeightMm, undefined, 'FAST');
  heightLeft -= pageHeightMm;

  while (heightLeft > 1) {
    position = heightLeft - imgHeightMm;
    pdf.addPage();
    pdf.addImage(dataUrl, 'PNG', 0, position, imgWidthMm, imgHeightMm, undefined, 'FAST');
    heightLeft -= pageHeightMm;
  }

  const safeName = fileName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');

  pdf.save(`${safeName || 'Orcamento-ALE-Pinturas'}.pdf`);
}
