import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { readReceiptPosition, receiptPosition } from './receipt-position';
export type DocNomina = Database['public']['Tables']['documentos_nomina']['Row'];
export const tipoDoc = (t: string) => (t === 'horas' ? 'Horas del mes' : 'Nómina');
export const mesTexto = (mes: string) => new Date(mes + 'T12:00:00').toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
export async function documentos(): Promise<DocNomina[]> {
  const { data, error } = await supabase.from('documentos_nomina').select('*').order('mes', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error; return data ?? [];
}
export async function abrirDocumento(d: DocNomina): Promise<Blob> {
      const { data, error } = await supabase.storage.from('nominas').download(d.archivo);
      if (error || !data) throw new Error('No se pudo abrir el documento');
    if (d.firma) {
      const { signedDocument } = await import('./signed-document');
      const original = await data.arrayBuffer();
      let position = readReceiptPosition(d.firma_posicion);
      if (!position && new TextDecoder().decode(new Uint8Array(original).subarray(0, 5)) === '%PDF-') {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        const task = pdfjs.getDocument({ data: new Uint8Array(original.slice(0)) });
        try {
          const pdf = await task.promise;
          for (let i = pdf.numPages; i >= 1 && !position; i--) {
            const page = await pdf.getPage(i); const viewport = page.getViewport({ scale: 1 });
            const text = await page.getTextContent();
            position = receiptPosition(text.items.filter((item) => 'str' in item), i - 1, viewport.width, viewport.height);
          }
        } finally { await task.destroy(); }
      }
      const bytes = await signedDocument(original, d.nombre_archivo || d.archivo, d.firma, d.firmado_at, position);
      return new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
    }
    return data;
}
