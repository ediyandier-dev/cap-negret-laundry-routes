import { useEffect, useRef, useState } from 'react';
import { Download, LoaderCircle, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { deliverFile } from '@/lib/file-delivery';

export function ReportPreview({ file, open, onOpenChange }: {
  file: { blob: Blob; filename: string }; open: boolean; onOpenChange: (open: boolean) => void;
}) {
  const sheets = useRef<HTMLDivElement>(null);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    const objectUrl = URL.createObjectURL(file.blob);
    setUrl(objectUrl); setBusy(true); setError('');
    const show = async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      if (cancelled) return;
      const task = pdfjs.getDocument({ data: new Uint8Array(await file.blob.arrayBuffer()) });
      dispose = () => { void task.destroy(); };
      const pdf = await task.promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        if (cancelled) return;
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width; canvas.height = viewport.height;
        canvas.className = 'mb-3 block h-auto w-full';
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', `Página ${i} del informe`);
        const context = canvas.getContext('2d');
        if (!context) throw new Error('No se pudo mostrar el informe');
        await page.render({ canvasContext: context, viewport }).promise;
        if (!cancelled) sheets.current?.appendChild(canvas);
      }
    };
    void show().catch(() => { if (!cancelled) setError('No se pudo mostrar la vista previa. El PDF sigue disponible para guardar.'); }).finally(() => { if (!cancelled) setBusy(false); });
    const container = sheets.current;
    return () => { cancelled = true; dispose?.(); container?.replaceChildren(); setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000); };
  }, [file, open]);
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent aria-describedby={undefined} className="flex h-[90dvh] max-w-3xl flex-col gap-3 p-3 pt-5">
      <DialogTitle className="pr-8">Informe de reparto</DialogTitle>
      <div className="min-h-0 flex-1 overflow-auto"><div ref={sheets} />
        {busy && <p className="flex items-center justify-center gap-2 py-6 text-muted-foreground"><LoaderCircle className="animate-spin" />Abriendo informe…</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" disabled={!url} asChild><a href={url || undefined} download={file.filename}><Download />Guardar PDF</a></Button>
        <Button variant="outline" onClick={() => { setError(''); void deliverFile(file.blob, file.filename).catch(() => setError('No se pudo compartir el informe. Prueba «Guardar PDF».')); }}><Share2 />Compartir</Button>
      </div>
    </DialogContent>
  </Dialog>;
}