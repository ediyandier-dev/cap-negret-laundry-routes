import { useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Camera, Paperclip, LoaderCircle, Trash2, Save } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import { extractClients } from '@/lib/client-import.functions';
import { parseClientCsv, importedClientSchema, onlyNewClients, type ImportedClient } from '@/lib/client-import';
import { getClientes, type Cliente } from '@/lib/data';

function dataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo abrir el archivo')); reader.readAsDataURL(file);
  });
}
export function ClientImportDialog({ close, onSave, registered }: { close: () => void; onSave: (rows: Cliente[]) => void; registered: Cliente[] }) {
  const extract = useServerFn(extractClients);
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ImportedClient[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [omitted, setOmitted] = useState(0);
  const [reviewed, setReviewed] = useState(false);
  async function preview(imported: ImportedClient[]) {
    const current = await getClientes();
    const newRows = onlyNewClients(imported, [...registered, ...current]);
    setRows(newRows);
    setOmitted(imported.length - newRows.length);
    setReviewed(true);
  }
  async function read(file?: File) {
    if (!file) return;
    setError('');
    if (file.size > 10 * 1024 * 1024) { setError('El archivo supera los 10 MB'); return; }
    setBusy(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'csv') { await preview(parseClientCsv(await file.text())); return; }
      if (!navigator.onLine) throw new Error('Conéctate para importar fotos y documentos');
      if (ext === 'docx' || ext === 'txt') {
        const content = ext === 'txt' ? await file.text() : (await (await import('mammoth/mammoth.browser')).extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
        await preview(await extract({ data: { filename: file.name, kind: 'text', content } }));
      } else if (ext === 'pdf' || ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        await preview(await extract({ data: { filename: file.name, kind: ext === 'pdf' ? 'pdf' : 'image', content: await dataUrl(file) } }));
      } else throw new Error('Adjunta una foto JPG, PNG o WebP, un PDF, Word (.docx), TXT o CSV');
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo leer el archivo'); }
    finally { setBusy(false); }
  }
  function patch(index: number, changes: Partial<ImportedClient>) { setRows((current) => current.map((r, i) => i === index ? { ...r, ...changes } : r)); }
  async function save() {
    setBusy(true);
    try {
      const current = await getClientes();
      const allRegistered = [...registered, ...current];
      const validated = rows.map((r) => importedClientSchema.parse(r));
      const newRows = onlyNewClients(validated, allRegistered);
      const nextOrder = Math.max(-1, ...allRegistered.map((c) => c.orden)) + 1;
      const clients = newRows.map((r, i) => ({ ...r, id: crypto.randomUUID(), orden: nextOrder + i }));
      if (!clients.length) { setRows([]); setOmitted((n) => n + rows.length); setReviewed(true); return; }
      onSave(clients);
    } catch { setError('Revisa los nombres y horarios antes de guardar'); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) close(); }}><DialogContent aria-describedby={undefined} className="flex max-h-[90dvh] w-[calc(100%-1rem)] max-w-xl flex-col gap-3 overflow-hidden p-4">
    <DialogTitle>Añadir clientes con foto o archivo</DialogTitle>
    <div className="grid grid-cols-2 gap-2">
      <Button type="button" variant="outline" disabled={busy} className="h-12" onClick={() => cameraInput.current?.click()}><Camera />Hacer foto</Button>
      <Button type="button" variant="outline" disabled={busy} className="h-12" onClick={() => fileInput.current?.click()}><Paperclip />Archivo o foto</Button>
    </div>
    <input ref={cameraInput} type="file" aria-label="Hacer foto de clientes" capture="environment" accept="image/jpeg,image/png,image/webp" disabled={busy} className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
    <input ref={fileInput} type="file" aria-label="Adjuntar archivo de clientes" accept=".csv,.pdf,.docx,.txt,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" disabled={busy} className="hidden" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ''; }} />
    {busy && <p role="status" className="flex items-center gap-2 text-muted-foreground"><LoaderCircle className="animate-spin" />Leyendo clientes…</p>}
    {error && <p role="alert" className="break-words text-destructive">{error}</p>}
    {omitted > 0 && <p role="status" className="text-sm text-muted-foreground">{omitted} clientes ya registrados o repetidos omitidos.</p>}
    {reviewed && !rows.length && !busy && <p className="text-sm text-muted-foreground">No hay clientes nuevos para añadir.</p>}
    {!!rows.length && <>
      <h3 className="font-bold">Revisar clientes · {rows.length}</h3>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto">
        {rows.map((r, i) => <div key={i} className="border-b border-border pb-3">
          <div className="flex items-center gap-2"><Input aria-label={`Nombre cliente ${i + 1}`} value={r.nombre} onChange={(e) => patch(i, { nombre: e.target.value })} /><Button variant="ghost" size="icon" aria-label={`Quitar cliente ${i + 1}`} title="Quitar cliente" onClick={() => setRows((rs) => rs.filter((_, n) => n !== i))}><Trash2 /></Button></div>
          <details className="mt-2"><summary className="cursor-pointer text-sm text-muted-foreground">{r.zona || 'Sin zona'} · Más datos</summary>
            <div className="mt-2 space-y-2">
              <label className="block text-sm">Zona<Input value={r.zona} onChange={(e) => patch(i, { zona: e.target.value })} /></label>
              <div className="grid grid-cols-2 gap-2"><label className="text-sm">H. apertura<Input type="time" value={r.hora_apertura} onChange={(e) => patch(i, { hora_apertura: e.target.value })} /></label><label className="text-sm">H. recogida<Input type="time" value={r.hora_recogida} onChange={(e) => patch(i, { hora_recogida: e.target.value })} /></label></div>
              <label className="block text-sm">Código de acceso<Input value={r.codigo_acceso} onChange={(e) => patch(i, { codigo_acceso: e.target.value })} /></label>
              <div className="flex flex-wrap gap-x-4">{([['tiene_llaves', 'Llaves'], ['papel', 'Papel'], ['activo', 'Activo']] as const).map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-primary" checked={r[key]} onChange={(e) => patch(i, { [key]: e.target.checked })} />{label}</label>)}</div>
              <label className="block text-sm">Notas<Textarea value={r.notas} onChange={(e) => patch(i, { notas: e.target.value })} /></label>
            </div>
          </details>
        </div>)}
      </div>
      <Button size="xl" disabled={busy} onClick={save}><Save />Guardar {rows.length} clientes</Button>
    </>}
  </DialogContent></Dialog>;
}