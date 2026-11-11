import Papa from 'papaparse';
import { esSi } from './ruta';
import { parseCantidad } from './cantidad';
export type FilaRuta = {
  orden: number; zona: string; cliente: string; hora_apertura: string; hora_reparto: string;
  papel: boolean; pago_contado: boolean; llaves: boolean; codigo_acceso: string; recogida: boolean;
  salen_carros: number; salen_sacas: number; notas: string;
};
export function parseRutaCsv(text: string): FilaRuta[] {
  const parsed = Papa.parse<Record<string,string>>(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.replace(/^\uFEFF/, '').trim().toLowerCase() });
  if (parsed.errors.length) throw new Error('CSV no válido: revisa sus columnas y separadores');
  return parsed.data.map((r, i) => {
    const cliente = r['cliente']?.trim() ?? '';
    if (!cliente) throw new Error(`Fila ${i+2}: falta el nombre del cliente`);
    const cant = (key: string) => { const n = parseCantidad(r[key]); if (n === null) throw new Error(`Fila ${i+2}: ${key} debe ser un número positivo, ¼ o ½`); return n; };
    const number = (key: string, fallback = 0) => {
      const n = r[key]?.trim() ? Number(r[key]) : fallback;
      if (!Number.isInteger(n) || n < 0) throw new Error(`Fila ${i+2}: ${key} debe ser un entero positivo o cero`);
      return n;
    };
    return { orden: number('orden', i+1), zona: r['zona'] ?? '', cliente, hora_apertura: r['hora_apertura'] ?? '', hora_reparto: r['hora_reparto'] ?? '', papel: esSi(r['papel']), pago_contado: esSi(r['pago_contado']), llaves: esSi(r['llaves']), codigo_acceso: r['codigo_acceso'] ?? '', recogida: esSi(r['recogida']), salen_carros: cant('salen_carros'), salen_sacas: cant('salen_sacas'), notas: r['notas'] ?? '' };
  }).sort((a,b) => a.orden-b.orden);
}
export const normalizarCliente = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');