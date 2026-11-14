import { useRouteClock } from '@/components/RouteCalendar';
import { fmtCantidad } from '@/lib/cantidad';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { VehiclePicker } from '@/components/VehiclePicker';
import { RouteReport } from '@/components/RouteReport';
import { LoadingChecklist } from '@/components/LoadingChecklist';
import { RouteTiming } from '@/components/RouteTiming';
import { canReturn, routeStage, soloLectura } from '@/lib/timing';
import { supabase } from '@/integrations/supabase/client';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Play, Flag, Check, KeyRound, FileText } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { metadata, misRutas, paradas, guardarEstado, guardarRecogida, type Parada } from '@/lib/cap';
const q=(id:string)=>queryOptions({queryKey:['driver-route',id],queryFn:async()=>{const r=(await misRutas()).find((r)=>r.id===id);return {r,ps:r?await paradas(id):[]};}});
export const Route=createFileRoute('/_authenticated/ruta-chofer/$id')({head:()=>metadata('Ruta del día','Paradas y recogida del chófer.'),loader:({context,params})=>context.queryClient.ensureQueryData(q(params.id)),component:DriverRoute});
function DriverRoute(){
 const now = useRouteClock();
 const {id}=Route.useParams();const {data,refetch}=useSuspenseQuery(q(id));const r=data.r;const queryClient=useQueryClient();
 useEffect(()=>{const refresh=()=>{void refetch();};window.addEventListener('rl:synced',refresh);const channel=supabase.channel(`driver-${id}-${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table:'rutas',filter:`id=eq.${id}`},refresh).on('postgres_changes',{event:'*',schema:'public',table:'paradas',filter:`ruta_id=eq.${id}`},refresh).subscribe();return()=>{window.removeEventListener('rl:synced',refresh);void supabase.removeChannel(channel);};},[id,refetch]);
 const change=async(patch:Parameters<typeof guardarEstado>[1])=>{if(!r)return;try{guardarEstado(r,patch);await refetch();}catch(e){toast.error((e as Error).message);}};
 if(!r)return <CapShell title="Ruta del día"><p>Ruta no encontrada</p></CapShell>;
 const lock=!now || soloLectura(r.fecha, now);
 const total=data.ps.reduce((t,p)=>({sc:t.sc+p.salen_carros,ss:t.ss+p.salen_sacas,ce:t.ce+p.entran_carros,se:t.se+p.entran_sacas}),{sc:0,ss:0,ce:0,se:0});
 const load = (stop: Parada, patch: { carros_cargados?: boolean; sacas_cargadas?: boolean }) => {
   try {
     const updated = guardarRecogida(stop, patch);
     queryClient.setQueryData(q(id).queryKey, (current: typeof data | undefined) => current ? { ...current, ps: current.ps.map(p => p.id === stop.id ? updated : p) } : current);
   } catch (error) { toast.error((error as Error).message); }
 };
 return <CapShell title="Ruta del día"><p className="mb-4 text-lg font-bold">{r.fecha.split('-').reverse().join('/')} · {r.matricula}</p><p className="mb-3 font-bold text-primary">{routeStage(r)}</p>{lock&&<p className="mb-3 rounded-lg border border-primary bg-secondary p-3 font-bold">Ruta no disponible: solo puedes verla. Disponible desde las 03:00 del {r.fecha.split('-').reverse().join('/')}.</p>}<VehiclePicker rutaId={r.id} matricula={r.matricula} disabled={lock||r.estado==='terminada'} onSaved={()=>void refetch()}/><div className="mb-4 space-y-2">{!lock&&r.estado==='enviada'&&<Button size="xl" className="w-full" onClick={()=>void change({estado:'en_curso',hora_salida:new Date().toISOString()})}><Play/>Iniciar ruta</Button>}{!lock&&r.estado==='en_curso'&&!r.hora_regreso&&<Button size="xl" className="w-full" disabled={!canReturn(data.ps)} onClick={()=>void change({hora_regreso:new Date().toISOString()})}><Flag/>Reparto terminado · Volver</Button>}{!lock&&r.estado==='en_curso'&&r.hora_regreso&&<Button size="xl" className="w-full" onClick={()=>void change({estado:'terminada',hora_llegada:new Date().toISOString()})}><Flag/>Llegué a lavandería · Finalizar</Button>}</div>{canReturn(data.ps)&&<section className="route-summary" aria-label="Resumen de ruta"><h2 className="mb-2 text-2xl font-bold">Todos los clientes completados</h2><p className="mb-3">{data.ps.length} clientes · {fmtCantidad(total.ce)} carros y {fmtCantidad(total.se)} sacas a lavandería</p><RouteReport ruta={r} stops={data.ps} actions/></section>}<LoadingChecklist stops={data.ps} disabled={lock||r.estado==='terminada'} onChange={load}/><RouteTiming ruta={r} stops={data.ps}/><p className="mb-1 font-bold">Total a lavandería: {fmtCantidad(total.ce)} carros · {fmtCantidad(total.se)} sacas</p><div className="mb-4 grid grid-cols-4 rounded-lg bg-primary p-3 text-center text-primary-foreground">{Object.entries(total).map(([k,v])=><div key={k}><b className="block text-2xl">{fmtCantidad(v)}</b><span className="text-xs uppercase">{k}</span></div>)}</div>{([['Pendiente',false],['Entregado',true]] as const).map(([t,done])=>{const list=data.ps.filter(p=>p.completada===done);return <section key={t} className="mb-6"><h2 className="mb-2 text-xl font-bold">{t} ({list.length})</h2>{list.length===0?<p className="text-sm text-muted-foreground">Ninguna parada</p>:[...new Set(list.map(p=>p.zona))].map(z=><div key={z} className="mb-3"><h3 className="mb-1 font-bold text-muted-foreground">{z||'Sin zona'}</h3><div className="space-y-2">{list.filter(p=>p.zona===z).map((p)=><Link key={p.id} to="/parada/$id" params={{id:p.id}} search={{ruta:id}} data-completed={p.completada} className="cap-stop-row block rounded-lg border border-border bg-card p-4"><div className="flex items-center justify-between"><h3 className="text-lg font-bold">{p.cliente_nombre}</h3>{p.completada&&<Check className="text-success"/>}</div><p className="text-sm">{p.hora_apertura||'—'} – {p.hora_recogida||'—'}</p><div className="my-2 flex gap-3">{p.papel&&<FileText/>}{p.tiene_llaves&&<KeyRound/>}{p.codigo_acceso&&<b>{p.codigo_acceso}</b>}</div><p className="font-bold text-primary">Llevo al cliente: SC {fmtCantidad(p.salen_carros)} · SS {fmtCantidad(p.salen_sacas)}</p><p className="font-bold">Llevo a lavandería: CE {fmtCantidad(p.entran_carros)} · SE {fmtCantidad(p.entran_sacas)}</p>{p.notas_admin&&<p className="mt-2 text-sm">{p.notas_admin}</p>}</Link>)}</div></div>)}</section>;})}</CapShell>;
}