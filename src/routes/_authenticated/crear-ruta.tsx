import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { DndContext, closestCenter, PointerSensor, useSensors, useSensor } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Upload, Plus, Trash2, GripVertical, Save } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { metadata, usuarios } from '@/lib/cap';
import { getClientes, hoy } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import { parseRutaCsv, normalizarCliente, type FilaRuta } from '@/lib/route-csv';
const usersQuery = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
const clientsQuery = queryOptions({ queryKey: ['clientes'], queryFn: getClientes });
export const Route = createFileRoute('/_authenticated/crear-ruta')({ validateSearch: (s: Record<string,unknown>): { importar?: boolean } => s['importar'] ? { importar: true } : {}, head: () => metadata('Crear ruta','Prepara e importa rutas de reparto en borrador.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(usersQuery), context.queryClient.ensureQueryData(clientsQuery)]); }, component: CrearRutaPage });
function CrearRutaPage() {
  const { importar } = Route.useSearch(); const navigate = useNavigate(); const qc = useQueryClient();
  const { data: people } = useSuspenseQuery(usersQuery); const { data: clients } = useSuspenseQuery(clientsQuery);
  const [fecha, setFecha] = useState(hoy()); const [chofer, setChofer] = useState(''); const [matricula, setMatricula] = useState('');
  const [rows, setRows] = useState<(FilaRuta & { key: string })[]>([]); const [zona, setZona] = useState(''); const [busy, setBusy] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  async function save() {
    if (!chofer || !fecha || !rows.length) { toast.error('Elige fecha, chófer y al menos una parada'); return; }
    if (!navigator.onLine) { toast.error('Conéctate para crear y enviar rutas'); return; }
    setBusy(true);
    try {
      const routeId = crypto.randomUUID();
      const created = await supabase.from('rutas').insert({ id: routeId, fecha, chofer_id: chofer, matricula, estado: 'borrador' });
      if (created.error) throw created.error;
      const known = new Map(clients.map((c) => [normalizarCliente(c.nombre), c]));
      const stops = [];
      for (const [index, row] of rows.entries()) {
        if (!row.cliente.trim()) throw new Error('Todas las paradas necesitan un cliente');
        let c = known.get(normalizarCliente(row.cliente));
        if (!c) {
          const inserted = await supabase.from('clientes').insert({ nombre: row.cliente.trim(), zona: row.zona, hora_apertura: row.hora_apertura, hora_recogida: row.hora_reparto, codigo_acceso: row.codigo_acceso, tiene_llaves: row.llaves, papel: row.papel, pago_contado: row.pago_contado, notas: row.notas, activo: true }).select().single();
          if (inserted.error) throw inserted.error;
          c = inserted.data; known.set(normalizarCliente(c.nombre), c);
        }
        stops.push({ ruta_id: routeId, cliente_id: c.id, orden: index, cliente_nombre: row.cliente, zona: row.zona, hora_apertura: row.hora_apertura, hora_recogida: row.hora_reparto, codigo_acceso: row.codigo_acceso, tiene_llaves: row.llaves, pago_contado: row.pago_contado, salen_carros: row.salen_carros, salen_sacas: row.salen_sacas, papel: row.papel, notas_admin: row.notas, recogida: row.recogida });
      }
      const inserted = await supabase.from('paradas').insert(stops);
      if (inserted.error) throw inserted.error;
      await qc.invalidateQueries(); toast.success('Ruta guardada en borrador'); navigate({ to: '/ruta-admin/$id', params: { id: routeId } });
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  }
  return <CapShell title={importar ? 'Importar ruta desde CSV' : 'Crear ruta'}><div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><label className="block font-bold">Fecha<Input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} className="mt-1 h-12" /></label><label className="block font-bold">Chófer<select aria-label="Chófer" value={chofer} onChange={(e) => setChofer(e.target.value)} className="mt-1 h-12 w-full rounded-md border border-input bg-card px-3"><option value="">Seleccionar chófer</option>{people.filter((u) => u.rol === 'chofer').map((u) => <option key={u.id} value={u.id}>{u.nombre || u.email}</option>)}</select></label></div><label className="block font-bold">Matrícula<Input value={matricula} onChange={(e) => setMatricula(e.target.value.toUpperCase())} className="mt-1 h-12" /></label>
    <Button variant="outline" size="xl" className="w-full" asChild><label><Upload />Importar ruta desde CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { setRows(parseRutaCsv(await file.text()).map((r) => ({ ...r, key: crypto.randomUUID() }))); toast.success('CSV cargado para revisión'); } catch (err) { toast.error((err as Error).message); } e.target.value = ''; }} /></label></Button>
    <div className="border-y border-border py-4"><label className="block font-bold">Añadir clientes por zona<select className="mt-1 h-12 w-full rounded-md border border-input bg-card px-3" value={zona} onChange={(e) => setZona(e.target.value)}><option value="">Todas las zonas</option>{[...new Set(clients.map((c) => c.zona))].map((z) => <option key={z}>{z}</option>)}</select></label><div className="mt-3 flex flex-wrap gap-2">{clients.filter((c) => c.activo && (!zona || c.zona===zona)).map((c) => <Button key={c.id} variant="outline" disabled={rows.some((r) => normalizarCliente(r.cliente)===normalizarCliente(c.nombre))} onClick={() => setRows((p) => [...p, { key: crypto.randomUUID(), orden: p.length+1, cliente: c.nombre, zona: c.zona, hora_apertura: c.hora_apertura || '', hora_reparto: c.hora_recogida || '', llaves: c.tiene_llaves, codigo_acceso: c.codigo_acceso || '', papel: c.papel, pago_contado: false, recogida: false, salen_carros: 0, salen_sacas: 0, notas: c.notas || '' }])}><Plus />{c.nombre}</Button>)}</div></div>
    <h2 className="text-xl font-bold">Vista previa · {rows.length} paradas</h2>
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => { if (!over) return; const a=rows.findIndex((r)=>r.key===active.id), b=rows.findIndex((r)=>r.key===over.id); if (a>=0&&b>=0) setRows(arrayMove(rows,a,b).map((r,i)=>({ ...r, orden:i+1 }))); }}><SortableContext items={rows.map((r)=>r.key)} strategy={verticalListSortingStrategy}><div className="space-y-4">{rows.map((r) => <Fila key={r.key} row={r} change={(patch) => setRows((p)=>p.map((x)=>x.key===r.key?{...x,...patch}:x))} remove={()=>setRows((p)=>p.filter((x)=>x.key!==r.key))} />)}</div></SortableContext></DndContext>
    <Button size="xl" disabled={busy || !rows.length} className="w-full" onClick={save}><Save />{busy ? 'Guardando…' : 'Crear borrador'}</Button>
  </div></CapShell>;
}
function Fila({ row:r, change, remove }: { row: FilaRuta & { key:string }; change: (p:Partial<FilaRuta>)=>void; remove:()=>void }) {
  const { attributes,listeners,setNodeRef,transform,transition } = useSortable({id:r.key});
  return <article ref={setNodeRef} style={{transform:CSS.Transform.toString(transform),transition}} className="rounded-lg border border-border bg-card p-3"><div className="mb-3 flex items-center gap-2"><Button variant="ghost" size="icon" className="touch-none" {...attributes} {...listeners} aria-label={`Reordenar ${r.cliente}`}><GripVertical /></Button><b className="flex-1">Parada {r.orden}</b><Button variant="ghost" size="icon" aria-label={`Quitar ${r.cliente}`} onClick={remove}><Trash2 /></Button></div><div className="grid grid-cols-2 gap-3">{([['cliente','Cliente'],['zona','Zona'],['hora_apertura','H. apertura'],['hora_reparto','H. reparto'],['codigo_acceso','Código acceso'],['notas','Notas']] as const).map(([k,label])=><label key={k} className="text-sm font-bold">{label}<Input value={r[k]} onChange={(e)=>change({[k]:e.target.value})} className="mt-1 h-12" /></label>)}{([['salen_carros','Salen carros (SC)'],['salen_sacas','Salen sacas (SS)']] as const).map(([k,label])=><label key={k} className="text-sm font-bold">{label}<Input type="number" min={0} step={1} value={r[k]} onChange={(e)=>change({[k]:Math.max(0,Math.floor(Number(e.target.value)))})} className="mt-1 h-12" /></label>)}</div><div className="mt-3 grid grid-cols-2 gap-2">{([['papel','Papel'],['pago_contado','Pago contado'],['llaves','Llaves'],['recogida','Recogida']] as const).map(([k,label])=><label key={k} className="flex h-11 items-center gap-2 text-sm font-bold"><input type="checkbox" checked={r[k]} className="h-5 w-5 accent-primary" onChange={(e)=>change({[k]:e.target.checked})}/>{label}</label>)}</div></article>;
}