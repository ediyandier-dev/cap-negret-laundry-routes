import { supabase } from '@/integrations/supabase/client';

/** Llama a una Edge Function de Supabase y devuelve su JSON o lanza el mensaje de error. */
export async function callEdge<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let message = error.message;
    const context = (error as { context?: Response }).context;
    if (context && typeof context.json === 'function') {
      try { const payload = await context.json(); if (payload?.error) message = payload.error; } catch { /* sin cuerpo JSON */ }
    }
    throw new Error(message || 'No se pudo completar la operación');
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) throw new Error(String(data.error));
  return data as T;
}
