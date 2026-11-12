import { fmtCantidad, redondearCuarto } from '@/lib/cantidad';
import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { Send, Download } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RouteTiming } from '@/components/RouteTiming';
import { StopPhotos } from '@/components/StopPhotos';
import { metadata, rutas, paradas, usuarios } from '@/lib/cap';
import { supabase } from '@/integrations/supabase/client';
import { VehiclePicker } from '@/components/VehiclePicker';
import { exportarInforme } from '@/lib/informe';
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
    <Button variant="outline" className="mb-5 w-full" onClick={() => exportarInforme(r.fecha, data.paradas.map((p) => ({ id:p.cliente_id, nombre:p.cliente_nombre, zona:p.zona, hora_apertura:p.hora_apertura, hora_recogida:p.hora_recogida, codigo_acceso:p.codigo_acceso, tiene_llaves:p.tiene_llaves, papel:p.papel, notas:p.notas_admin, orden:p.orden, activo:true })), data.paradas.map((p) => ({ id:p.id,fecha:r.fecha,cliente_id:p.cliente_id,recogida:p.recogida,papel:p.papel,pago_contado:p.pago_contado,salen_carros:p.salen_carros,salen_sacas:p.salen_sacas,entran_carros:p.entran_carros,entran_sacas:p.entran_sacas,observaciones:p.observaciones,hecho:p.completada })), {fecha:r.fecha,hora_salida:r.hora_salida,hora_llegada:r.hora_llegada,matricula:r.matricula,chofer:data.users.find((u)=>u.id===r.chofer_id)?.nombre||''})}><Download />Informe PDF</Button>
    <RouteTiming ruta={r} stops={data.paradas}/><div className="space-y-3">{data.paradas.map((p) => <article key={p.id} className="rounded-lg border border-border bg-card p-4"><h3 className="text-lg font-bold">{p.orden+1}. {p.cliente_nombre}</h3><p className="text-sm text-muted-foreground">{p.zona} · {p.hora_apertura} – {p.hora_recogida}</p><div className="my-3 grid grid-cols-2 gap-3">{(['salen_carros','salen_sacas'] as const).map((k) => <label key={k} className="font-bold">{k==='salen_carros'?'SC':'SS'}<Input type="number" min={0} step={0.25} defaultValue={p[k]} className="mt-1 h-12" onBlur={async (e) => { const result=await supabase.from('paradas').update(k === 'salen_carros' ? { salen_carros_n: redondearCuarto(Number(e.target.value)) } : { salen_sacas_n: redondearCuarto(Number(e.target.value)) }).eq('id',p.id); if(result.error) toast.error('No se pudo guardar'); else void refetch(); }} /></label>)}</div><label className="flex items-center gap-2 font-bold"><input type="checkbox" checked={p.papel} className="h-5 w-5 accent-primary" onChange={async(e)=>{ await supabase.from('paradas').update({papel:e.target.checked}).eq('id',p.id); void refetch(); }} />Papel</label><label className="mt-3 block font-bold">Notas<Input defaultValue={p.notas_admin} className="mt-1 h-12" onBlur={async(e)=>{await supabase.from('paradas').update({notas_admin:e.target.value}).eq('id',p.id);void refetch();}} /></label><p className="mt-3 text-sm font-bold">{p.completada?'Hecha':'Pendiente'} · CE {fmtCantidad(p.entran_carros)} · SE {fmtCantidad(p.entran_sacas)}{p.recogida?' · Recogida':''}</p>{p.observaciones&&<p>{p.observaciones}</p>}<Link to="/parada/$id" params={{id:p.id}} search={{ruta:id}} className="my-3 block font-bold text-primary underline">Editar entrega y recogida</Link><StopPhotos paradaId={p.id}/></article>)}</div>
  </CapShell>;
}