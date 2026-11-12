import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Upload, Trash2, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PayrollViewer } from '@/components/PayrollViewer';
import { metadata, usuarios } from '@/lib/cap';
import { supabase } from '@/integrations/supabase/client';
import { documentos, mesTexto, tipoDoc } from '@/lib/nominas';
const docsQuery = queryOptions({ queryKey: ['nominas'], queryFn: documentos });
const usersQuery = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
export const Route = createFileRoute('/_authenticated/nominas')({ head: () => metadata('Nóminas y horas', 'Envía nóminas y horas del mes a los chóferes para firmar.'), loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(docsQuery), context.queryClient.ensureQueryData(usersQuery)]), component: NominasAdmin });
function NominasAdmin() {
  const { data: docs, refetch } = useSuspenseQuery(docsQuery); const { data: users } = useSuspenseQuery(usersQuery);
  const chofs = users.filter((u) => u.rol === 'chofer');
  const [chofer, setChofer] = useState(''); const [mes, setMes] = useState(new Date().toISOString().slice(0, 7)); const [tipo, setTipo] = useState<'nomina' | 'horas'>('nomina'); const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [filtro, setFiltro] = useState('');
  const nombre = (id: string) => users.find((u) => u.id === id)?.nombre.trim() || 'Sin nombre';
  const subir = async () => {
    if (!chofer || !mes || !file) return toast.error('Elige chófer, mes y archivo');
    setBusy(true);
    const ext = file.name.split('.').pop() || 'pdf'; const path = `${chofer}/${mes}/${tipo}-${crypto.randomUUID()}.${ext}`;
    const up = await supabase.storage.from('nominas').upload(path, file, { contentType: file.type || undefined });
    if (up.error) { setBusy(false); return toast.error('No se pudo subir el archivo'); }
    const ins = await supabase.from('documentos_nomina').insert({ chofer_id: chofer, mes: mes + '-01', tipo, archivo: path, nombre_archivo: file.name });
    setBusy(false);
    if (ins.error) return toast.error('No se pudo guardar');
    toast.success(`${tipoDoc(tipo)} enviada a ${nombre(chofer)}`); setFile(null); void refetch(); return undefined;
  };
  const borrar = async (id: string, archivo: string) => { if (!confirm('¿Eliminar este documento?')) return; await supabase.from('documentos_nomina').delete().eq('id', id); await supabase.storage.from('nominas').remove([archivo]); void refetch(); };
  return <CapShell title="Nóminas y horas">
    <section className="mb-6 space-y-3 rounded-lg border border-border bg-card p-4"><h2 className="text-xl font-bold">Enviar documento</h2>
      <select aria-label="Chófer" value={chofer} onChange={(e) => setChofer(e.target.value)} className="h-12 w-full rounded-md border border-input bg-card px-3"><option value="">Elige chófer</option>{chofs.map((u) => <option key={u.id} value={u.id}>{u.nombre.trim() || 'Sin nombre'}</option>)}</select>
      <div className="grid grid-cols-2 gap-2"><Input type="month" aria-label="Mes" value={mes} onChange={(e) => setMes(e.target.value)} className="h-12" /><select aria-label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as 'nomina' | 'horas')} className="h-12 rounded-md border border-input bg-card px-3"><option value="nomina">Nómina</option><option value="horas">Horas del mes</option></select></div>
      <Input type="file" accept="application/pdf,image/*,.doc,.docx,.xls,.xlsx" aria-label="Archivo" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="h-12" />
      <Button size="xl" className="w-full" disabled={busy} onClick={() => void subir()}><Upload />Enviar al chófer</Button>
    </section>
    <select aria-label="Filtrar por chófer" value={filtro} onChange={(e) => setFiltro(e.target.value)} className="mb-3 h-12 w-full rounded-md border border-input bg-card px-3"><option value="">Todos los chóferes</option>{chofs.map((u) => <option key={u.id} value={u.id}>{u.nombre.trim() || 'Sin nombre'}</option>)}</select>
    {!docs.length ? <p className="text-muted-foreground">Aún no has enviado nóminas ni horas.</p> : <div className="space-y-2">{docs.filter((d) => !filtro || d.chofer_id === filtro).map((d) => <article key={d.id} className="rounded-lg border border-border bg-card p-3"><div className="flex items-start justify-between gap-2"><div><b className="block">{nombre(d.chofer_id)} · {tipoDoc(d.tipo)}</b><span className="text-sm capitalize">{mesTexto(d.mes)}</span><span className={`mt-1 flex items-center gap-1 text-sm font-bold ${d.firmado_at ? 'text-success' : 'text-primary'}`}>{d.firmado_at ? <><CheckCircle2 className="h-4 w-4" />Firmado el {new Date(d.firmado_at).toLocaleString('es-ES')}</> : <><Clock className="h-4 w-4" />Pendiente de firma</>}</span></div><div className="flex gap-1"><PayrollViewer document={d} compact onPosition={async (position) => { const { data, error } = await supabase.from('documentos_nomina').update({ firma_posicion: { ...position } }).eq('id', d.id).select('id').single(); if (error || !data) throw error || new Error('No se guardó la ubicación'); await refetch(); }} /><Button size="icon" variant="outline" aria-label="Eliminar" onClick={() => void borrar(d.id, d.archivo)}><Trash2 /></Button></div></div>{d.firma?.startsWith('data:image/png;base64,') && <img src={d.firma} alt={`Firma de ${nombre(d.chofer_id)}`} className="mt-2 h-16 rounded border border-border bg-card" />}</article>)}</div>}
  </CapShell>;
}
