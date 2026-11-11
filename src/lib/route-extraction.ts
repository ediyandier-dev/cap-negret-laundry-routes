import { z } from 'zod';

export const extractedRowSchema = z.object({
  orden: z.number().int().nonnegative(), cliente: z.string().trim().min(1), zona: z.string(),
  hora_apertura: z.string(), hora_reparto: z.string(), papel: z.boolean(), pago_contado: z.boolean(),
  llaves: z.boolean(), codigo_acceso: z.string(), recogida: z.boolean(),
  salen_carros: z.number().nonnegative().refine((n) => Number.isInteger(n * 4)), salen_sacas: z.number().nonnegative().refine((n) => Number.isInteger(n * 4)), notas: z.string(),
});
export const extractionSchema = z.object({ filas: z.array(extractedRowSchema).min(1) });
export function readExtractedRows(text: string) {
  const result = extractionSchema.safeParse(JSON.parse(text));
  if (!result.success) throw new Error('No se pudo leer una ruta válida. Prueba con una foto más clara o un documento legible.');
  return result.data.filas;
}