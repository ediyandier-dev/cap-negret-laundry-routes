import { describe, expect, it } from 'vitest';
import { receiptPosition, readReceiptPosition } from '@/lib/receipt-position';

describe('posición de Recibí', () => {
  it('localiza Recibí con acento y conserva la página y coordenadas PDF', () => {
    expect(receiptPosition([{ str: 'RECIBÍ:', transform: [1, 0, 0, 1, 420, 180], width: 35, height: 10 }], 1, 595, 842)).toEqual({ pageIndex: 1, x: 420, y: 194, width: 150, height: 45 });
  });
  it('no inventa la posición en una hoja escaneada sin texto', () => {
    expect(receiptPosition([], 0, 595, 842)).toBeNull();
  });
  it('descarta una posición guardada inválida', () => {
    expect(readReceiptPosition({ pageIndex: -1, x: 0, y: 0, width: 150, height: 45 })).toBeNull();
  });
});