import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CapShell } from '@/components/CapShell';
import { metadata, rutas } from '@/lib/cap';
const q = queryOptions({ queryKey: ['rutas'], queryFn: rutas });
export const Route = createFileRoute('/_authenticated/chofer')({ head: () => metadata('Mis rutas','Rutas enviadas al chófer.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: ChoferPage });
function ChoferPage() {
  const { data } = useSuspenseQuery(q);
  return <CapShell title="Mis rutas">{!data.length ? <div className="empty-state"><h2 className="text-xl font-bold">No tienes rutas enviadas</h2></div> : data.map((r) => <article key={r.id} className="mb-3 rounded-lg border border-border bg-card p-4"><b>{r.fecha.split('-').reverse().join('/')}</b><p>{r.matricula} · {r.estado.replace('_', ' ')}</p></article>)}</CapShell>;
}