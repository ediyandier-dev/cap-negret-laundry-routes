import { useEffect, useRef, useState } from 'react';
import { Download, Eye, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { abrirDocumento, tipoDoc, type DocNomina } from '@/lib/nominas';
import { deliverFile } from '@/lib/file-delivery';
import { toast } from 'sonner';

export function PayrollViewer({ document, compact = false }: { document: DocNomina; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<Blob | null>(null);
  const sheets = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let objectUrl = '';
    let dispose: (() => void) | undefined;
    setBusy(true); setError(''); setFile(null);
    const show = async () => {
      const blob = await abrirDocumento(document);
      if (cancelled) return;
      objectUrl = URL.createObjectURL(blob); setFile(blob);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (new TextDecoder().decode(bytes.subarray(0, 5)) === '%PDF-') {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
        if (cancelled) return;
        const task = pdfjs.getDocument({ data: bytes });
        dispose = () => { void task.destroy(); };
        const pdf = await task.promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          if (cancelled || !sheets.current) return;
          const page = await pdf.getPage(i);
          const viewport = page.getViewport({ scale: 1.5 });
          const canvas = window.document.createElement('canvas');
          canvas.width = viewport.width; canvas.height = viewport.height;
          canvas.className = 'mb-3 block h-auto w-full';
          canvas.setAttribute('aria-label', `Página ${i}`);
          canvas.setAttribute('role', 'img');
          const context = canvas.getContext('2d');
          if (!context) throw new Error('No se pudo mostrar el documento');
          await page.render({ canvasContext: context, viewport }).promise;
          if (!cancelled) sheets.current?.appendChild(canvas);
        }
      } else if (blob.type.startsWith('image/')) {
        const image = window.document.createElement('img');
        image.src = objectUrl; image.alt = tipoDoc(document.tipo); image.className = 'h-auto w-full';
        if (!cancelled) sheets.current?.appendChild(image);
      } else {
        throw new Error('Descarga este archivo para abrirlo con su aplicación.');
      }
    };
    void show().catch(() => { if (!cancelled) setError('No se pudo mostrar el documento. Puedes descargarlo si está disponible.'); }).finally(() => { if (!cancelled) setBusy(false); });
    return () => { cancelled = true; dispose?.(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [open, document]);
  const download = () => {
    if (!file) return;
    const filename = document.firma ? `${tipoDoc(document.tipo)}-firmada.pdf` : document.nombre_archivo || 'documento';
    void deliverFile(file, filename).catch(() => toast.error('No se pudo descargar. Abre la app en Chrome o Safari e inténtalo de nuevo.'));
  };
  return <><Button variant="outline" size={compact ? 'icon' : 'default'} className={compact ? undefined : 'flex-1'} aria-label={compact ? 'Ver documento' : 'Ver'} onClick={() => setOpen(true)}><Eye />{!compact && 'Ver'}</Button>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent aria-describedby={undefined} className="flex h-[90dvh] max-w-3xl flex-col gap-3 p-3 pt-5"><DialogTitle className="pr-8">{tipoDoc(document.tipo)}</DialogTitle>
      <div className="min-h-0 flex-1 overflow-auto"><div ref={sheets} />{busy && <p className="flex items-center justify-center gap-2 py-6 text-muted-foreground"><LoaderCircle className="animate-spin" />Abriendo documento…</p>}{error && <p role="alert" className="py-4 text-destructive">{error}</p>}</div>
      <Button variant="outline" disabled={!file} onClick={download}><Download />Descargar</Button>
    </DialogContent></Dialog>
  </>;
}