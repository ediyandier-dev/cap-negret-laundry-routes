import { describe, it, expect } from 'vitest';
import { parseRutaPdfItems } from '@/lib/route-pdf';
const h = ['Zona','H.Ap.','H.Re.','Cliente','Pa','PC','Ll','Cód.Ac.','R','SC','SS','CE','SE'];
const xs = [10,40,60,80,150,165,180,195,225,240,255,270,285];
const line = (cells: string[], y: number) => cells.map((s, i) => ({ str: s, x: xs[i]!, y, page: 1 })).filter((c) => c.str);
describe('parseRutaPdfItems', () => {
  it('lee paradas con PC como pago al contado e ignora totales', () => {
    const rows = parseRutaPdfItems([...line(h, 500), ...line(['Centro','08:00','','Hotel Sol','X','X','','1234','','3','2','',''], 480), ...line(['TOTALES','','','','','','','','','3','2','',''], 460)]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ zona: 'Centro', cliente: 'Hotel Sol', papel: true, pago_contado: true, llaves: false, codigo_acceso: '1234', salen_carros: 3, salen_sacas: 2 });
  });
});
