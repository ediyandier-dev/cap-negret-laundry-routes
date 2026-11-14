import { fmtCantidad, redondearCuarto } from '@/lib/cantidad';
import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Send, ArrowUp, ArrowDown } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RouteTiming } from '@/components/RouteTiming';
import { StopPhotos } from '@/components/StopPhotos';
import { metadata, rutas, paradas, usuarios } from '@/lib/cap';
import { supabase } from '@/integrations/supabase/client';
import { VehiclePicker } from '@/components/VehiclePicker';
import { RouteReport } from '@/components/RouteReport';
import { moveStop } from '@/lib/stop-workflow';
const detailQuery = (id: string) => queryOptions({ queryKey: ['route-detail', id], queryFn: async () => { const [rs, ps, us] = await Promise.all([rutas(), paradas(id), usuarios()]); return { ruta: rs.find((r) => r.id === id), paradas: ps, users: us }; } });
export const Route = createFileRoute('/_authenticated/ruta-admin/$id')({ head: () => metadata('Revisar ruta','Revisa y envía la ruta al chófer.'), loader: ({ context, params }) => context.queryClient.ensureQueryData(detailQuery(params.id)), component: DetailPage });
function DetailPage() {
  const { id } = Route.useParams(); const { data, refetch } = useSuspenseQuery(detailQuery(id));
  useEffect(() => { const channel = supabase.channel(`route-${id}-${crypto.randomUUID()}`).on('postgres_changes', { event: '*', schema: 'public', table: 'paradas', filter: `ruta_id=eq.${id}` }, () => { void refetch(); }).on('postgres_changes', { event: '*', schema: 'public', table: 'rutas', filter: `id=eq.${id}` }, () => { void refetch(); }).subscribe(); return () => { void supabase.removeChannel(channel); }; }, [id, refetch]);
  const r = data.ruta;
  if (!r) return <CapShell title="Ruta"><p>Ruta no encontrada</p></CapShell>;
  return <CapShell title="Revisar ruta"><h2 className="text-2xl font-bold">{r.fecha.split('-').reverse().join('/')}</h2><p className="mb-4">{data.users.find((u) => u.id === r.chofer_id)?.nombre} · {r.estado.replace('_', ' ')}</p>
    <VehiclePicker rutaId={id} matricula={r.matricula} onSaved={() => void refetch()} />
    <Button size="xl" className="mb-3 w-full" disabled={!data.paradas.length || !!r.hora_salida} onClick={async () => { const res = await supabase.from('rutas').update({ estado: 'enviada' }).eq('id', id); if (res.error) toast.error('No se pudo enviar'); else { toast.success('Ruta enviada al chófer'); await refetch(); } }}><Send />{r.estado === 'borrador' ? 'Enviar ruta al chófer' : 'Reenviar ruta'}</Button>
    <RouteReport ruta={r} stops={data.paradas} driver={data.users.find(u=>u.id===r.chofer_id)?.nombre || ''} actions />
    <p className="mb-4 text-lg font-bold">{data.paradas.filter(p=>p.completada).length} / {data.paradas.length} clientes completados</p>
    <RouteTiming ruta={r} stops={data.paradas}/><div className="space-y-3">{data.paradas.map((p, index) => <article key={p.id} data-completed={p.completada} className="cap-stop-row rounded-lg border border-border bg-card p-4"><div className="flex items-center gap-2"><h3 className="min-w-0 flex-1 text-lg font-bold">{index+1}. {p.cliente_nombre}</h3>{!r.hora_salida&&<div className="flex gap-1">{([-1,1] as const).map(direction=><Button key={direction} size="icon" variant="outline" disabled={direction===-1 ? index===0 : index===data.paradas.length-1} title={direction===-1?'Subir cliente':'Bajar cliente'} aria-label={`${direction===-1?'Subir':'Bajar'} ${p.cliente_nombre}`} onClick={async()=>{const next=moveStop(data.paradas,p.id,direction);const result=await supabase.rpc('reordenar_paradas_ruta',{_ruta:id,_ids:next.map(p=>p.id)});if(result.error)toast.error(result.error.message);else await refetch();}}>{direction===-1?<ArrowUp/>:<ArrowDown/>}</Button>)}</div>}</div><p className="text-sm text-muted-foreground">{p.zona} · {p.hora_apertura} – {p.hora_recogida}</p><details className="mt-3"><summary className="cursor-pointer font-bold text-primary">Ver cantidades, fotos y nota</summary><div className="my-3 grid grid-cols-2 gap-3">{(['salen_carros','salen_sacas'] as const).map((k) => <label key={k} className="font-bold">{k==='salen_carros'?'SC':'SS'}<Input type="number" min={0} step={0.25} defaultValue={p[k]} className="mt-1 h-12" onBlur={async (e) => { const result=await supabase.from('paradas').update(k === 'salen_carros' ? { salen_carros_n: redondearCuarto(Number(e.target.value)) } : { salen_sacas_n: redondearCuarto(Number(e.target.value)) }).eq('id',p.id); if(result.error) toast.error('No se pudo guardar'); else void refetch(); }} /></label>)}</div><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={p.papel} className="h-5 w-5 accent-primary" onChange={async(e)=>{ await supabase.from('paradas').update({papel:e.target.checked}).eq('id',p.id); void refetch(); }} />Papel</label><label className="mt-3 block font-bold">Notas<Input defaultValue={p.notas_admin} className="mt-1 h-12" onBlur={async(e)=>{await supabase.from('paradas').update({notas_admin:e.target.value}).eq('id',p.id);void refetch();}} /></label><p className="mt-3 text-sm font-bold">{p.completada?'Hecha':'Pendiente'} · CE {fmtCantidad(p.entran_carros)} · SE {fmtCantidad(p.entran_sacas)}{p.recogida?' · Recogida':''}</p>{p.observaciones&&<p>{p.observaciones}</p>}<Link to="/parada/$id" params={{id:p.id}} search={{ruta:id}} className="my-3 block font-bold text-primary underline">Editar entrega y recogida</Link><StopPhotos paradaId={p.id} readOnly/></details></article>)}</div>
  </CapShell>;
}