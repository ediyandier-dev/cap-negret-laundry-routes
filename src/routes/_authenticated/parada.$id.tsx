import { fmtCantidad, redondearCuarto } from '@/lib/cantidad';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Plus, Minus, Check, Phone, MapPin, KeyRound, FileText } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { StopPhotos } from '@/components/StopPhotos';
import { toast } from 'sonner';
import { metadata, rutas, paradas, guardarRecogida } from '@/lib/cap';
import { collectionPatch, clientMapQuery } from '@/lib/stop-workflow';
import { stopStart, completionTime, duration, secondsBetween, soloLectura } from '@/lib/timing';
import { useClock } from '@/components/RouteTiming';
const q = (ruta: string) => queryOptions({ queryKey: ['paradas-driver', ruta], queryFn: async () => ({ ps: await paradas(ruta), r: (await rutas()).find(r => r.id === ruta) }) });
export const Route = createFileRoute('/_authenticated/parada/$id')({ validateSearch: (s: Record<string, unknown>) => ({ ruta: String(s['ruta'] || '') }), head: () => metadata('Cliente y recogida', 'Datos del cliente, recogida, fotos y nota de la parada.'), loader: ({ context, location }) => context.queryClient.ensureQueryData(q(String(new URLSearchParams(location.searchStr).get('ruta') || ''))), component: Stop });
function Stop() {
  const { id } = Route.useParams(), { ruta } = Route.useSearch();
  const { data } = useSuspenseQuery(q(ruta));
  const [p, setP] = useState(data.ps.find(p => p.id === id));
  const nav = useNavigate(), qc = useQueryClient(), now = useClock();
  useEffect(() => {
    if (!p) return;
    const start = stopStart(p, data.r, new Date().toISOString());
    if (start) { try { setP(guardarRecogida(p, { hora_inicio: start })); } catch (e) { toast.error((e as Error).message); } }
  }, [p, data.r]);
  if (!p) return <CapShell title="Cliente"><p>Cliente no encontrado</p></CapShell>;
  const active = data.r?.estado === 'en_curso' && !data.r.hora_regreso;
  const locked = !data.r || soloLectura(data.r.fecha, new Date(now));
  const canSave = !locked && (active || !!p.hora_completada);
  const setQuantity = (key: 'entran_carros' | 'entran_sacas', value: number) => setP({ ...p, [key]: redondearCuarto(value) });
  return <CapShell title={p.cliente_nombre}>
    <div className="client-signals">
      <div><span>Cód. Ac.</span><strong>{p.codigo_acceso || '—'}</strong></div>
      <div><KeyRound aria-hidden="true"/><span>Ll</span><strong>{p.tiene_llaves ? 'Sí' : 'No'}</strong></div>
      <div><FileText aria-hidden="true"/><span>Pa</span><strong>{p.papel ? 'Sí' : 'No'}</strong></div>
    </div>
    <dl className="client-facts"><div><dt>Zona</dt><dd>{p.zona || '—'}</dd></div><div><dt>P.C</dt><dd>{p.pago_contado ? 'Sí' : 'No'}</dd></div><div><dt>H. Ap.</dt><dd>{p.hora_apertura || '—'}</dd></div><div><dt>H. Re.</dt><dd>{p.hora_recogida || '—'}</dd></div></dl>
    <div className="mb-4 grid grid-cols-2 gap-2"><Button variant="outline" disabled={!p.telefono} asChild={!!p.telefono}>{p.telefono ? <a href={`tel:${p.telefono}`}><Phone/>Llamar</a> : <><Phone/>Llamar</>}</Button><Button variant="outline" asChild><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clientMapQuery(p))}`} target="_blank" rel="noreferrer"><MapPin/>Cómo llegar</a></Button></div>
    {!p.telefono && <p className="mb-4 text-muted-foreground">Sin teléfono registrado</p>}
    {p.notas_admin && <p className="mb-4 border-l-4 border-primary pl-3">{p.notas_admin}</p>}
    {p.hora_inicio && <p className="mb-4 font-bold tabular-nums">Tiempo en parada: {duration(secondsBetween(p.hora_inicio, p.hora_completada, now))}</p>}
    {!canSave && <p className="mb-4 text-primary">{locked ? 'Ruta no disponible todavía' : 'Inicia la ruta para guardar este cliente'}</p>}
    <section aria-label="Hoja de ruta" className="border-y border-border py-4">
      <h2 className="mb-3 text-xl font-bold">Entrega y recogida</h2>
      <div className="mb-4 grid grid-cols-2 gap-3">{(['salen_carros', 'salen_sacas'] as const).map(key => <div key={key} className="quantity-sheet"><span>{key === 'salen_carros' ? 'SC · Carros que llevo' : 'SS · Sacas que llevo'}</span><strong>{fmtCantidad(p[key])}</strong></div>)}</div>
      <label className="mb-3 flex min-h-14 items-center gap-3 font-bold"><input type="checkbox" className="size-6 accent-primary" disabled={!canSave} checked={p.recogida} onChange={e => setP({ ...p, recogida: e.target.checked })}/>R · Recogida</label>
      {(['entran_carros', 'entran_sacas'] as const).map(key => <div key={key} className="mb-4 border-b border-border pb-4"><h3 className="mb-2 font-bold">{key === 'entran_carros' ? 'CE · Carros que recojo' : 'SE · Sacas que recojo'}</h3><div className="flex items-center justify-between gap-3"><Button size="stepper" variant="outline" disabled={!canSave} aria-label={`Restar ${key}`} onClick={() => setQuantity(key, p[key] - 1)}><Minus/></Button><strong className="min-w-16 text-center text-4xl tabular-nums">{fmtCantidad(p[key])}</strong><Button size="stepper" disabled={!canSave} aria-label={`Sumar ${key}`} onClick={() => setQuantity(key, p[key] + 1)}><Plus/></Button></div><div className="mt-2 grid grid-cols-3 gap-2">{([['−¼', -0.25], ['+¼', 0.25], ['+½', 0.5]] as const).map(([text, delta]) => <Button key={text} variant="outline" disabled={!canSave} onClick={() => setQuantity(key, p[key] + delta)}>{text}</Button>)}</div></div>)}
      <StopPhotos paradaId={p.id} readOnly={!canSave}/>
      <label className="block font-bold">Nota del cliente<Textarea aria-label="Nota del cliente" disabled={!canSave} className="my-2 min-h-28 text-lg" value={p.observaciones} onChange={e => setP({ ...p, observaciones: e.target.value })}/></label>
    </section>
    {p.completada && canSave && <Button variant="outline" className="mt-4 w-full" onClick={() => { try { setP(guardarRecogida(p, { completada: false })); } catch (e) { toast.error((e as Error).message); } }}>Cambiar a pendiente</Button>}
    <Button size="xl" className="mt-4 w-full" disabled={!canSave} onClick={async () => {
      try {
        guardarRecogida(p, { ...collectionPatch(p), completada: true, hora_completada: completionTime(p, new Date().toISOString()) });
        toast.success(navigator.onLine ? 'Cliente guardado' : 'Cliente guardado en el móvil');
        await qc.invalidateQueries(); await nav({ to: '/ruta-chofer/$id', params: { id: ruta } });
      } catch (e) { toast.error((e as Error).message); }
    }}><Check/>Guardar cliente</Button>
  </CapShell>;
}
