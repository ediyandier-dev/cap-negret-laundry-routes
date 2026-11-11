import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { DndContext, closestCenter, PointerSensor, useSensors, useSensor } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Upload, FileText, Plus, Trash2, GripVertical, Save, ClipboardPaste } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { metadata, usuarios, vehiculos, vehiculoHabitual, nombreVehiculo } from '@/lib/cap';
import { getClientes, hoy } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import { leerRutaPdf } from '@/lib/route-pdf';
import { ordenarPorEntrega } from '@/lib/delivery-order';
import { parseRutaCsv, normalizarCliente, type FilaRuta } from '@/lib/route-csv';
const usersQuery = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
const vehiclesQuery = queryOptions({ queryKey: ['vehiculos'], queryFn: vehiculos });
const clientsQuery = queryOptions({ queryKey: ['clientes'], queryFn: getClientes });
export const Route = createFileRoute('/_authenticated/crear-ruta')({ validateSearch: (s: Record<string,unknown>): { importar?: boolean } => s['importar'] ? { importar: true } : {}, head: () => metadata('Crear ruta','Prepara e importa rutas de reparto en borrador.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(usersQuery), context.queryClient.ensureQueryData(clientsQuery), context.queryClient.ensureQueryData(vehiclesQuery)]); }, component: CrearRutaPage });
function CrearRutaPage() {
  const { importar } = Route.useSearch(); const navigate = useNavigate(); const qc = useQueryClient();
  const { data: people } = useSuspenseQuery(usersQuery); const { data: clients } = useSuspenseQuery(clientsQuery); const { data: vehicles } = useSuspenseQuery(vehiclesQuery);
  const [fecha, setFecha] = useState(hoy()); const [chofer, setChofer] = useState(''); const [matricula, setMatricula] = useState('');
  const [rows, setRows] = useState<(FilaRuta & { key: string })[]>([]); const [zona, setZona] = useState(''); const [busy, setBusy] = useState(false);
  const [csvText, setCsvText] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  function previewCsv(content: string) {
    try { setRows(ordenarPorEntrega(parseRutaCsv(content).map((r) => ({ ...r, key: crypto.randomUUID() })), clients)); toast.success('CSV cargado para revisión'); }
    catch (err) { toast.error((err as Error).message); }
  }
  async function save() {
    if (!chofer || !fecha || !rows.length) { toast.error('Elige fecha, chófer y al menos una parada'); return; }
    if (!navigator.onLine) { toast.error('Conéctate para crear y enviar rutas'); return; }
    setBusy(true);
    try {
      const created = await supabase.rpc('crear_ruta_csv', { _fecha: fecha, _chofer: chofer, _matricula: matricula, _filas: rows.map(({ key, ...r }) => r) });
      if (created.error || !created.data) throw new Error(created.error?.message || 'No se pudo crear la ruta');
      const routeId = created.data;
      await qc.invalidateQueries(); toast.success('Ruta guardada en borrador'); navigate({ to: '/ruta-admin/$id', params: { id: routeId } });
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <CapShell title={importar ? 'Importar ruta desde CSV' : 'Crear ruta'}><div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><label className="block font-bold">Fecha<Input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} className="mt-1 h-12" /></label><label className="block font-bold">Chófer<select aria-label="Chófer" value={chofer} onChange={(e) => { setChofer(e.target.value); const v = vehiculoHabitual(vehicles, e.target.value); if (v) setMatricula(v.matricula); }} className="mt-1 h-12 w-full rounded-md border border-input bg-card px-3"><option value="">Seleccionar chófer</option>{people.filter((u) => u.rol === 'chofer').map((u) => <option key={u.id} value={u.id}>{u.nombre.trim() || 'Sin nombre'}</option>)}</select></label></div><label className="block font-bold">Vehículo<select aria-label="Vehículo" value={matricula} onChange={(e) => setMatricula(e.target.value)} className="mt-1 h-12 w-full rounded-md border border-input bg-card px-3"><option value="">Seleccionar vehículo</option>{vehicles.filter((v) => v.activo).map((v) => <option key={v.id} value={v.matricula}>{nombreVehiculo(v)}</option>)}</select></label>
    <Button variant="outline" size="xl" className="w-full" asChild><label><Upload />Importar ruta desde CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { previewCsv(await file.text()); } catch (err) { toast.error((err as Error).message); } e.target.value = ''; }} /></label></Button>
    <Button variant="outline" size="xl" className="w-full" asChild><label><FileText />Importar ruta desde PDF<input type="file" accept=".pdf,application/pdf" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ''; if (!file) return; try { const filas = await leerRutaPdf(file); setRows(ordenarPorEntrega(filas.map((r) => ({ ...r, key: crypto.randomUUID() })), clients)); toast.success('PDF cargado para revisión'); } catch (err) { toast.error((err as Error).message); } }} /></label></Button>
    <div className="space-y-3"><label className="block font-bold" htmlFor="csv-content">Pegar contenido CSV</label><Textarea id="csv-content" value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={6} className="min-h-36 font-mono text-sm" spellCheck={false} /><Button variant="outline" size="xl" className="w-full" disabled={!csvText.trim()} onClick={() => previewCsv(csvText)}><ClipboardPaste />Vista previa del CSV</Button></div>
    <div className="border-y border-border py-4"><label className="block font-bold">Añadir clientes por zona<select className="mt-1 h-12 w-full rounded-md border border-input bg-card px-3" value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas las zonas</option>{[...new Set(clients.map((c) => c.zona))].map((z) => <option key={z}>{z}</option>)}</select></label><div className="mt-3 flex flex-wrap gap-2">{clients.filter((c) => c.activo && (!zona || c.zona===zona)).map((c) => <Button key={c.id} variant="outline" disabled={rows.some((r) => normalizarCliente(r.cliente)===normalizarCliente(c.nombre))} onClick={() => setRows((p) => ordenarPorEntrega([...p, { key: crypto.randomUUID(), orden: p.length+1, cliente: c.nombre, zona: c.zona, hora_apertura: c.hora_apertura || '', hora_reparto: c.hora_recogida || '', llaves: c.tiene_llaves, codigo_acceso: c.codigo_acceso || '', papel: c.papel, pago_contado: false, recogida: false, salen_carros: 0, salen_sacas: 0, notas: c.notas || '' }], clients))}><Plus />{c.nombre}</Button>)}</div></div>
    <h2 className="text-xl font-bold">Vista previa · {rows.length} paradas</h2>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (!over) return; const a=rows.findIndex((r)=>r.key===active.id), b=rows.findIndex((r)=>r.key===over.id); if (a>=0&&b>=0) setRows(arrayMove(rows,a,b).map((r,i)=>({ ...r, orden:i+1 }))); }}><SortableContext items={rows.map((r)=>r.key)} strategy={verticalListSortingStrategy}><div className="space-y-4">{rows.map((r) => <Fila key={r.key} row={r} change={(patch) => setRows((p)=>p.map((x)=>x.key===r.key?{...x,...patch}:x))} remove={()=>setRows((p)=>p.filter((x)=>x.key!==r.key))} />)}</div></SortableContext></DndContext>
    <Button size="xl" disabled={busy || !rows.length} className="w-full" onClick={save}><Save />{busy ? 'Guardando…' : 'Crear borrador'}</Button>
  </div></CapShell>;
}
function Fila({ row:r, change, remove }: { row: FilaRuta & { key:string }; change: (p:Partial<FilaRuta>)=>void; remove:()=>void }) {
  const { attributes,listeners,setNodeRef,transform,transition } = useSortable({id:r.key});
  return <article ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition}} className="rounded-lg border border-border bg-card p-3"><div className="mb-3 flex items-center gap-2"><Button variant="ghost" size="icon" className="touch-none" {...attributes} {...listeners} aria-label={`Reordenar ${r.cliente}`}><GripVertical /></Button><b className="flex-1">Parada {r.orden}</b><Button variant="ghost" size="icon" aria-label={`Quitar ${r.cliente}`} onClick={remove}><Trash2 /></Button></div><div className="grid grid-cols-2 gap-3">{([['cliente','Cliente'],['zona','Zona'],['hora_apertura','H. apertura'],['hora_reparto','H. reparto'],['codigo_acceso','Código acceso'],['notas','Notas']] as const).map(([k,label])=><label key={k} className="text-sm font-bold">{label}<Input value={r[k]} onChange={(e)=>change({[k]:e.target.value})} className="mt-1 h-12" /></label>)}{([['salen_carros','Salen carros (SC)'],['salen_sacas','Salen sacas (SS)']] as const).map(([k,label])=><label key={k} className="text-sm font-bold">{label}<Input type="number" min={0} step={1} value={r[k]} onChange={(e)=>change({[k]:Math.max(0,Math.floor(Number(e.target.value)))})} className="mt-1 h-12" /></label>)}</div><div className="mt-3 grid grid-cols-2 gap-2">{([['papel','Papel'],['pago_contado','Pago contado'],['llaves','Llaves'],['recogida','Recogida']] as const).map(([k,label])=><label key={k} className="flex h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" checked={r[k]} className="h-5 w-5 accent-primary" onChange={(e)=>change({[k]:e.target.checked})}/>{label}</label>)}</div></article>;
}