import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { RouteTiming } from '@/components/RouteTiming';
import { canReturn, routeStage } from '@/lib/timing';
import { supabase } from '@/integrations/supabase/client';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Play, Flag, Check, KeyRound, FileText } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { metadata, misRutas, paradas, guardarEstado } from '@/lib/cap';
const q=(id:string)=>queryOptions({queryKey:['driver-route',id],queryFn:async()=>{const r=(await misRutas()).find((r)=>r.id===id);return {r,ps:r?await paradas(id):[]};}});
export const Route=createFileRoute('/_authenticated/ruta-chofer/$id')({head:()=>metadata('Ruta del día','Paradas y recogida del chófer.'),loader:({context,params})=>context.queryClient.ensureQueryData(q(params.id)),component:DriverRoute});
function DriverRoute(){
 const {id}=Route.useParams();const {data,refetch}=useSuspenseQuery(q(id));const r=data.r;
 useEffect(()=>{const refresh=()=>{void refetch();};window.addEventListener('rl:synced',refresh);const channel=supabase.channel(`driver-${id}-${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table:'rutas',filter:`id=eq.${id}`},refresh).on('postgres_changes',{event:'*',schema:'public',table:'paradas',filter:`ruta_id=eq.${id}`},refresh).subscribe();return()=>{window.removeEventListener('rl:synced',refresh);void supabase.removeChannel(channel);};},[id,refetch]);
 const change=async(patch:Parameters<typeof guardarEstado>[1])=>{if(!r)return;try{guardarEstado(r,patch);await refetch();}catch(e){toast.error((e as Error).message);}};
 if(!r)return <CapShell title="Ruta del día"><p>Ruta no encontrada</p></CapShell>;
 const total=data.ps.reduce((t,p)=>({sc:t.sc+p.salen_carros,ss:t.ss+p.salen_sacas,ce:t.ce+p.entran_carros,se:t.se+p.entran_sacas}),{sc:0,ss:0,ce:0,se:0});
 const zones=[...new Set(data.ps.map((p)=>p.zona))];
 return <CapShell title="Ruta del día"><p className="mb-4 text-lg font-bold">{r.fecha.split('-').reverse().join('/')} · {r.matricula}</p><p className="mb-3 font-bold text-primary">{routeStage(r)}</p><div className="mb-4 space-y-2">{r.estado==='enviada'&&<Button size="xl" className="w-full" onClick={()=>void change({estado:'en_curso',hora_salida:new Date().toISOString()})}><Play/>Iniciar ruta</Button>}{r.estado==='en_curso'&&!r.hora_regreso&&<Button size="xl" className="w-full" disabled={!canReturn(data.ps)} onClick={()=>void change({hora_regreso:new Date().toISOString()})}><Flag/>Reparto terminado · Volver</Button>}{r.estado==='en_curso'&&r.hora_regreso&&<Button size="xl" className="w-full" onClick={()=>void change({estado:'terminada',hora_llegada:new Date().toISOString()})}><Flag/>Llegué a lavandería · Finalizar</Button>}</div><RouteTiming ruta={r} stops={data.ps}/><div className="mb-4 grid grid-cols-4 rounded-lg bg-primary p-3 text-center text-primary-foreground">{Object.entries(total).map(([k,v])=><div key={k}><b className="block text-2xl">{v}</b><span className="text-xs uppercase">{k}</span></div>)}</div>{zones.map((z)=><section key={z} className="mb-5"><h2 className="mb-2 text-lg font-bold">{z||'Sin zona'}</h2><div className="space-y-2">{data.ps.filter((p)=>p.zona===z).map((p)=><Link key={p.id} to="/parada/$id" params={{id:p.id}} search={{ruta:id}} className="block rounded-lg border border-border bg-card p-4"><div className="flex items-center justify-between"><h3 className="text-lg font-bold">{p.cliente_nombre}</h3>{p.completada&&<Check className="text-success"/>}</div><p className="text-sm">{p.hora_apertura||'—'} – {p.hora_recogida||'—'}</p><div className="my-2 flex gap-3">{p.papel&&<FileText/>}{p.tiene_llaves&&<KeyRound/>}{p.codigo_acceso&&<b>{p.codigo_acceso}</b>}</div><p className="font-bold text-primary">Se lleva: SC {p.salen_carros} · SS {p.salen_sacas}</p>{p.notas_admin&&<p className="mt-2 text-sm">{p.notas_admin}</p>}</Link>)}</div></section>)}</CapShell>;
}