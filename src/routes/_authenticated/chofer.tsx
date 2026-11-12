import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CapShell } from '@/components/CapShell';
import { metadata, misRutas, rutasPorMes } from '@/lib/cap';
const q = queryOptions({ queryKey: ['mis-rutas'], queryFn: misRutas });
export const Route = createFileRoute('/_authenticated/chofer')({ head: () => metadata('Mis rutas','Rutas enviadas al chófer.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: ChoferPage });
function ChoferPage() {
  const { data } = useSuspenseQuery(q);
  return <CapShell title="Mis rutas">{!data.length ? <div className="empty-state"><h2 className="text-xl font-bold">No tienes rutas enviadas</h2></div> : rutasPorMes(data).map(([mes, rs]) => <section key={mes} className="mb-4"><h2 className="mb-2 text-sm font-black uppercase tracking-wide text-primary">{mes}</h2>{rs.map((r) => <Link to="/ruta-chofer/$id" params={{id:r.id}} key={r.id} className="mb-1.5 block rounded-lg border border-border bg-card px-3 py-2"><b className="mr-2">{r.fecha.split('-').reverse().join('/')}</b><span className="text-sm">{r.matricula} · {r.estado.replace('_', ' ')}</span></Link>)}</section>)}</CapShell>;
}