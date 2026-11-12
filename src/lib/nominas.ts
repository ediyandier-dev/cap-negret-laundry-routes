import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
export type DocNomina = Database['public']['Tables']['documentos_nomina']['Row'];
export const tipoDoc = (t: string) => (t === 'horas' ? 'Horas del mes' : 'Nómina');
export const mesTexto = (mes: string) => new Date(mes + 'T12:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
export async function documentos(): Promise<DocNomina[]> {
  const { data, error } = await supabase.from('documentos_nomina').select('*').order('mes', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error; return data ?? [];
}
export async function abrirDocumento(d: DocNomina) {
  const w = window.open('', '_blank');
  try {
    if (d.firma) {
      const { data, error } = await supabase.storage.from('nominas').download(d.archivo);
      if (error || !data) throw new Error('No se pudo abrir el documento');
      const { signedDocument } = await import('./signed-document');
      const bytes = await signedDocument(await data.arrayBuffer(), d.nombre_archivo || d.archivo, d.firma, d.firmado_at);
      const url = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }));
      if (w) w.location.href = url; else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 600_000);
      return;
    }
    const { data, error } = await supabase.storage.from('nominas').createSignedUrl(d.archivo, 600);
    if (error || !data) throw new Error('No se pudo abrir el documento');
    if (w) w.location.href = data.signedUrl; else window.location.href = data.signedUrl;
  } catch (error) { w?.close(); throw error; }
}
