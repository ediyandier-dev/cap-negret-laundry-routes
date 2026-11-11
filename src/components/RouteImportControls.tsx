import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Camera, Paperclip, ClipboardPaste, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { extractRoute } from '@/lib/route-import.functions';
import { parseRutaCsv, type FilaRuta } from '@/lib/route-csv';
import { leerRutaPdf } from '@/lib/route-pdf';

function dataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo abrir el archivo')); reader.readAsDataURL(file);
  });
}
export function RouteImportControls({ onRows }: { onRows: (rows: FilaRuta[]) => void }) {
  const extract = useServerFn(extractRoute);
  const [busy, setBusy] = useState(false); const [text, setText] = useState(''); const [error, setError] = useState('');
  function preview(content: string) {
    try { onRows(parseRutaCsv(content)); setError(''); toast.success('CSV cargado para revisión'); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo leer el CSV'); }
  }
  async function read(file?: File) {
    if (!file) return;
    setError('');
    if (!navigator.onLine) { setError('Conéctate para importar fotos y documentos'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('El archivo supera los 10 MB'); return; }
    setBusy(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let rows: FilaRuta[];
      if (ext === 'csv') rows = parseRutaCsv(await file.text());
      else if (ext === 'pdf') {
        try { rows = await leerRutaPdf(file); }
        catch { rows = await extract({ data: { filename: file.name, kind: 'pdf', content: await dataUrl(file) } }); }
      } else if (ext === 'docx' || ext === 'txt') {
        const content = ext === 'txt' ? await file.text() : (await (await import('mammoth/mammoth.browser')).extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        rows = await extract({ data: { filename: file.name, kind: 'text', content } });
      } else if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        rows = await extract({ data: { filename: file.name, kind: 'image', content: await dataUrl(file) } });
      } else throw new Error('Adjunta una foto JPG, PNG o WebP, un PDF, Word (.docx), TXT o CSV');
      onRows(rows); toast.success('Archivo cargado para revisión');
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo leer el archivo. Inténtalo de nuevo.'); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">
      <Button asChild variant="outline" size="xl" disabled={busy}><label><Camera />Hacer foto<input disabled={busy} aria-label="Hacer foto de la ruta" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} /></label></Button>
      <Button asChild variant="outline" size="xl" disabled={busy}><label><Paperclip />Adjuntar archivo<input disabled={busy} aria-label="Adjuntar foto o documento" type="file" accept=".csv,.pdf,.docx,.txt,image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} /></label></Button>
    </div>
    {busy && <p role="status" className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="animate-spin" />Leyendo archivo…</p>}
    {error && <p role="alert" className="break-words text-destructive">{error}</p>}
    <label className="block font-bold" htmlFor="csv-content">Pegar contenido CSV</label>
    <Textarea id="csv-content" value={text} onChange={(e) => setText(e.target.value)} rows={4} className="font-mono text-sm" spellCheck={false} />
    <Button variant="outline" size="xl" className="w-full" disabled={busy || !text.trim()} onClick={() => preview(text)}><ClipboardPaste />Vista previa del CSV</Button>
  </div>;
}