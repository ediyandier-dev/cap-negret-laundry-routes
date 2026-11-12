import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CapShell } from '@/components/CapShell';
import { metadata, misRutas, rutasPorDia, diaLargo } from '@/lib/cap';
const q = queryOptions({ queryKey: ['mis-rutas'], queryFn: misRutas });
export const Route = createFileRoute('/_authenticated/chofer')({ head: () => metadata('Mis rutas','Rutas enviadas al chófer.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: ChoferPage });
function ChoferPage() {
  const { data } = useSuspenseQuery(q);
  return <CapShell title="Mis rutas">{!data.length ? <div className="empty-state"><h2 className="text-xl font-bold">No tienes rutas enviadas</h2></div> : rutasPorDia(data).map(([dia, rs]) => <section key={dia} className="mb-5"><h2 className="mb-2 text-sm font-black uppercase tracking-wide text-primary capitalize">{diaLargo(dia)}</h2>{rs.map((r) => <Link to="/ruta-chofer/$id" params={{id:r.id}} key={r.id} className="mb-3 block rounded-lg border border-border bg-card p-4"><b>{r.fecha.split('-').reverse().join('/')}</b><p>{r.matricula} · {r.estado.replace('_', ' ')}</p></Link>)}</section>)}</CapShell>;
}