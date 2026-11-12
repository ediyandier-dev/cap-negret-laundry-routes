import { useState } from 'react';
import { RouteCalendar, useRouteClock } from '@/components/RouteCalendar';
import { RouteAvailability } from '@/components/RouteAvailability';
import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CapShell } from '@/components/CapShell';
import { metadata, misRutas, rutasPorMes } from '@/lib/cap';
const q = queryOptions({ queryKey: ['mis-rutas'], queryFn: misRutas });
export const Route = createFileRoute('/_authenticated/chofer')({ head: () => metadata('Mis rutas','Rutas enviadas al chófer.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: ChoferPage });
function ChoferPage() {
  const now = useRouteClock();
  const [fecha, setFecha] = useState('');
  const { data } = useSuspenseQuery(q);
  const filtered = data.filter(r => !fecha || r.fecha === fecha);
  return <CapShell title="Mis rutas"><RouteCalendar routes={data} fecha={fecha} onSelect={setFecha} now={now}/>{!data.length ? <div className="empty-state"><h2 className="text-xl font-bold">No tienes rutas enviadas</h2></div> : !filtered.length ? <p className="py-4 text-center text-muted-foreground">No hay rutas para esta fecha.</p> : rutasPorMes(filtered).map(([mes, rs]) => <section key={mes} className="mb-4"><h2 className="mb-2 text-sm font-black uppercase tracking-wide text-primary">{mes}</h2>{rs.map((r) => <Link to="/ruta-chofer/$id" params={{id:r.id}} key={r.id} className="mb-1.5 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">{now && r.estado !== 'terminada' && <RouteAvailability fecha={r.fecha} now={now}/>}<div className="min-w-0"><b className="mr-2">{r.fecha.split('-').reverse().join('/')}</b><span className="text-sm">{r.matricula} · {r.estado.replace('_', ' ')}</span></div></Link>)}</section>)}</CapShell>;
}