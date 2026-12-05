import { callEdge } from './edge';
import { readExtractedRows } from './route-extraction';

type Archivo = { filename: string; content: string; kind: 'image' | 'pdf' | 'text' };

// Antes usaba la IA de Lovable. Ahora es la Edge Function `extraer-documento` de Supabase (Gemini).
export const extractRoute = async ({ data }: { data: Archivo }) => {
  const { text } = await callEdge<{ text: string }>('extraer-documento', { ...data, tipo: 'ruta' });
  return readExtractedRows(text);
};
