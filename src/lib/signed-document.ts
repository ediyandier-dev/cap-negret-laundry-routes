import { PDFDocument, StandardFonts } from 'pdf-lib';
import type { ReceiptPosition } from './receipt-position';

/** Preserve the original sheet and reserve extra space for the stored signature. */
export async function signedDocument(bytes: ArrayBuffer | Uint8Array, filename: string, signature: string, signedAt: string | null, position?: ReceiptPosition | null): Promise<Uint8Array> {
  const extension = filename.split('.').pop()?.toLowerCase();
  const source = bytes instanceof ArrayBuffer ? new Uint8Array(bytes) : bytes;
  const isPdf = new TextDecoder().decode(source.subarray(0, 5)) === '%PDF-';
  let pdf: PDFDocument;
  if (isPdf) {
    const original = await PDFDocument.load(bytes);
    if (position) {
      const page = original.getPages()[position.pageIndex];
      if (!page || position.x < 0 || position.y < 0 || position.x + position.width > page.getWidth() || position.y + position.height > page.getHeight()) throw new Error('La firma debe quedar dentro de la hoja');
      const ink = await original.embedPng(signature);
      const scale = Math.min(position.width / ink.width, position.height / ink.height);
      page.drawImage(ink, { x: position.x, y: position.y, width: ink.width * scale, height: ink.height * scale });
      return original.save();
    }
    const last = original.getPages().at(-1);
    if (!last) throw new Error('El PDF no contiene hojas');
    const { width, height } = last.getSize();
    pdf = await PDFDocument.create();
    const preceding = original.getPageIndices().slice(0, -1);
    for (const copied of await pdf.copyPages(original, preceding)) pdf.addPage(copied);
    const sheet = pdf.addPage([width, height + 110]);
    if (last.node.Contents()) {
      const embedded = await pdf.embedPage(last);
      sheet.drawPage(embedded, { x: 0, y: 110, width, height });
    }
  } else if (extension && ['png', 'jpg', 'jpeg'].includes(extension)) {
    pdf = await PDFDocument.create();
    const image = extension === 'png' ? await pdf.embedPng(bytes) : await pdf.embedJpg(bytes);
    const page = pdf.addPage([595.28, 841.89]);
    const scale = Math.min((page.getWidth() - 40) / image.width, (page.getHeight() - 150) / image.height);
    const width = image.width * scale; const height = image.height * scale;
    page.drawImage(image, { x: (page.getWidth() - width) / 2, y: page.getHeight() - 20 - height, width, height });
  } else {
    throw new Error('Para mostrar la firma en la hoja, envía el documento en PDF, JPG o PNG.');
  }
  const page = pdf.getPages().at(-1);
  if (!page) throw new Error('El documento no contiene hojas');
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const ink = await pdf.embedPng(signature);
  const scale = Math.min((page.getWidth() - 40) / ink.width, 55 / ink.height);
  page.drawText('Firma del trabajador', { x: 20, y: 88, size: 10, font });
  page.drawImage(ink, { x: 20, y: 25, width: ink.width * scale, height: ink.height * scale });
  if (signedAt) page.drawText(`Firmado el ${new Date(signedAt).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}`, { x: 20, y: 12, size: 8, font });
  return pdf.save();
}