import { PDFDocument, StandardFonts } from 'pdf-lib';

/** Preserve the original sheet and reserve extra space for the stored signature. */
export async function signedDocument(bytes: ArrayBuffer | Uint8Array, filename: string, signature: string, signedAt: string | null): Promise<Uint8Array> {
  const extension = filename.split('.').pop()?.toLowerCase();
  const isPdf = new TextDecoder().decode(new Uint8Array(bytes instanceof ArrayBuffer ? bytes : bytes.buffer, bytes instanceof ArrayBuffer ? 0 : bytes.byteOffset, 5)) === '%PDF-';
  let pdf: PDFDocument;
  if (isPdf) {
    pdf = await PDFDocument.load(bytes);
    const last = pdf.getPages().at(-1);
    if (!last) throw new Error('El PDF no contiene hojas');
    const { width, height } = last.getSize();
    last.setSize(width, height + 110);
    last.translateContent(0, 110);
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