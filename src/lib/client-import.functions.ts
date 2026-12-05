import { callEdge } from './edge';
import { readImportedClients } from './client-import';

type Archivo = { filename: string; content: string; kind: 'image' | 'pdf' | 'text' };

// Antes usaba la IA de Lovable. Ahora es la Edge Function `extraer-documento` de Supabase (Gemini).
export const extractClients = async ({ data }: { data: Archivo }) => {
  const { text } = await callEdge<{ text: string }>('extraer-documento', { ...data, tipo: 'clientes' });
  return readImportedClients(text);
};
