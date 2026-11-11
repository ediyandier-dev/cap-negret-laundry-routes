import Papa from 'papaparse';
import { z } from 'zod';
import { esSi } from './ruta';
import { normalizarCliente } from './route-csv';

const hora = z.string().refine((value) => !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value), 'Hora no válida');
export const importedClientSchema = z.object({
  nombre: z.string().trim().min(1), zona: z.string(), hora_apertura: hora, hora_recogida: hora,
  codigo_acceso: z.string(), tiene_llaves: z.boolean(), papel: z.boolean(), notas: z.string(), activo: z.boolean(),
});
export type ImportedClient = z.infer<typeof importedClientSchema>;
export function onlyNewClients<T extends { nombre: string }>(rows: T[], registered: { nombre: string }[]): T[] {
  const seen = new Set(registered.map((c) => normalizarCliente(c.nombre)));
  return rows.filter((row) => {
    const key = normalizarCliente(row.nombre);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
export function readImportedClients(text: string): ImportedClient[] {
  try { return z.object({ clientes: z.array(importedClientSchema).min(1) }).parse(JSON.parse(text)).clientes; }
  catch { throw new Error('No se pudieron leer clientes válidos. Revisa el archivo o prueba con una foto más clara.'); }
}
export function parseClientCsv(text: string): ImportedClient[] {
  const result = Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_') });
  if (result.errors.length) throw new Error('CSV no válido. Revisa las columnas y los separadores.');
  const clientes = result.data.filter((r) => (r['nombre'] || r['cliente'])?.trim()).map((r) => ({
    nombre: (r['nombre'] || r['cliente'] || '').trim(), zona: r['zona'] || '', hora_apertura: r['hora_apertura'] || '',
    hora_recogida: r['hora_recogida'] || '', codigo_acceso: r['codigo_acceso'] || '',
    tiene_llaves: esSi(r['tiene_llaves'] || r['llaves']), papel: esSi(r['papel']), notas: r['notas'] || '',
    activo: r['activo'] ? esSi(r['activo']) : true,
  }));
  return readImportedClients(JSON.stringify({ clientes }));
}