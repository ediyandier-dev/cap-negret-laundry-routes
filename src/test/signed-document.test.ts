import { describe, expect, it } from 'vitest';
import { PDFDocument, PDFName } from 'pdf-lib';
import { signedDocument } from '@/lib/signed-document';

const ink = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
describe('firma en la hoja', () => {
  it('sitúa la firma en el espacio Recibí sin ampliar ni añadir hojas', async () => {
    const original = await PDFDocument.create(); original.addPage([595, 842]).drawText('Recibi', { x: 420, y: 180 });
    const result = await PDFDocument.load(await signedDocument(await original.save(), 'nomina.pdf', ink, null, { pageIndex: 0, x: 410, y: 195, width: 150, height: 45 }));
    expect(result.getPageCount()).toBe(1);
    expect(result.getPages()[0]?.getHeight()).toBe(842);
    expect(result.getPages()[0]?.node.Resources()?.lookup(PDFName.of('XObject'))?.toString()).toContain('/Image');
  });
  it('rechaza posiciones fuera de la hoja original', async () => {
    const original = await PDFDocument.create(); original.addPage([595, 842]);
    await expect(signedDocument(await original.save(), 'nomina.pdf', ink, null, { pageIndex: 0, x: 590, y: 195, width: 150, height: 45 })).rejects.toThrow('dentro de la hoja');
  });
  it('conserva las hojas del PDF e incorpora la firma en la última sin tapar el contenido', async () => {
    const original = await PDFDocument.create();
    original.addPage([595, 842]); original.addPage([595, 842]).drawText('Contenido original');
    const result = await PDFDocument.load(await signedDocument(await original.save(), 'nomina.pdf', ink, '2026-11-12T11:50:00Z'));
    expect(result.getPageCount()).toBe(2);
    expect(result.getPages()[0]?.getHeight()).toBe(842);
    const last = result.getPages().at(-1);
    expect(last?.getHeight()).toBe(952);
    expect(last?.node.Resources()?.lookup(PDFName.of('XObject'))?.toString()).toContain('/Image');
  });
  it('convierte una hoja en imagen a PDF con firma en la misma hoja', async () => {
    const bytes = Uint8Array.from(atob(ink.split(',')[1] ?? ''), (c) => c.charCodeAt(0));
    const result = await PDFDocument.load(await signedDocument(bytes, 'horas.png', ink, null));
    expect(result.getPageCount()).toBe(1);
    expect(result.getPages()[0]?.node.Resources()?.lookup(PDFName.of('XObject'))?.toString().match(/\/Image/g)).toHaveLength(2);
  });
  it('no simula un documento firmado para formatos que no puede conservar', async () => {
    await expect(signedDocument(new Uint8Array([1, 2, 3]), 'nomina.docx', ink, null)).rejects.toThrow('PDF, JPG o PNG');
  });
});