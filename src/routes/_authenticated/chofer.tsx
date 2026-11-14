import { useEffect, useState } from 'react';
import { RouteCalendar, useRouteClock } from '@/components/RouteCalendar';
import { RouteAvailability } from '@/components/RouteAvailability';
import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CapShell } from '@/components/CapShell';
import { RouteOverview } from '@/components/RouteOverview';
import { ChevronRight } from 'lucide-react';
import { metadata, misRutas, rutasPorMes, paradas } from '@/lib/cap';
const q = queryOptions({ queryKey: ['mis-rutas'], queryFn: misRutas });
export const Route = createFileRoute('/_authenticated/chofer')({ head: () => metadata('Mis rutas','Rutas enviadas al chófer.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: ChoferPage });
function ChoferPage() {
  const now = useRouteClock();
  const [fecha, setFecha] = useState('');
  const { data } = useSuspenseQuery(q);
  useEffect(() => { if (!navigator.onLine) return; let cancelled=false; const prepare=async()=>{for(const r of data){if(cancelled)break;await paradas(r.id).catch(()=>undefined);}};void prepare();return()=>{cancelled=true;}; }, [data]);
  const filtered = data.filter(r => !fecha || r.fecha === fecha);
  return <CapShell title="Mis rutas"><div className="cap-page-heading"><h2>Mi reparto</h2><span className="cap-route-count">{data.length} rutas</span></div><RouteOverview routes={data}/><div className="cap-dashboard"><RouteCalendar routes={data} fecha={fecha} onSelect={setFecha} now={now}/><div>{!data.length ? <div className="empty-state"><h2 className="text-xl font-bold">No tienes rutas enviadas</h2></div> : !filtered.length ? <p className="py-4 text-center text-muted-foreground">No hay rutas para esta fecha.</p> : rutasPorMes(filtered).map(([mes, rs]) => <section key={mes} className="mb-4"><h2 className="cap-month-heading">{mes}</h2>{rs.map((r) => <Link to="/ruta-chofer/$id" params={{id:r.id}} key={r.id} className="cap-route-row mb-2"><div className="cap-date-tile"><strong>{r.fecha.slice(8)}</strong><span>{r.fecha.slice(5,7)} / {r.fecha.slice(2,4)}</span></div>{now && r.estado !== 'terminada' && <RouteAvailability fecha={r.fecha} now={now}/>}<div className="min-w-0 flex-1"><b className="block text-sm">{r.matricula || 'Sin matrícula'}</b><span className="cap-stage" data-stage={r.estado}>{r.estado.replace('_', ' ')}</span></div><ChevronRight className="size-4 shrink-0 text-muted-foreground"/></Link>)}</section>)}</div></div></CapShell>;
}