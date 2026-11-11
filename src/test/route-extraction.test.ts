import { describe, expect, it } from 'vitest';
import { readExtractedRows } from '../lib/route-extraction';

const row = { orden: 1, cliente: 'Cliente documento', zona: 'Altea', hora_apertura: '', hora_reparto: '', papel: false, pago_contado: true, llaves: false, codigo_acceso: '0012', recogida: false, salen_carros: 3, salen_sacas: 2, notas: '' };
describe('Lectura de rutas adjuntas', () => {
  it('conserva cliente, cantidades y ceros iniciales del documento', () => {
    expect(readExtractedRows(JSON.stringify({ filas: [row] }))).toEqual([row]);
  });
  it('rechaza documentos sin clientes', () => {
    expect(() => readExtractedRows('{"filas":[]}')).toThrow();
  });
  it('rechaza cantidades negativas', () => {
    expect(() => readExtractedRows(JSON.stringify({ filas: [{ ...row, salen_carros: -1 }] }))).toThrow();
  });
});