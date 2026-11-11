import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Plus, Upload, ChevronRight, Route as RouteIcon, UserPlus } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { metadata, rutas, usuarios } from '@/lib/cap';
const routesQuery = queryOptions({ queryKey: ['rutas'], queryFn: rutas });
const usersQuery = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
export const Route = createFileRoute('/_authenticated/admin')({ head: () => metadata('Administración','Crea y envía rutas a los chóferes.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(routesQuery), context.queryClient.ensureQueryData(usersQuery)]); }, component: AdminPage });
function AdminPage() {
  const { data: routes } = useSuspenseQuery(routesQuery); const { data: users } = useSuspenseQuery(usersQuery);
  return <CapShell title="Administración"><h2 className="mb-4 text-2xl font-black">Rutas de reparto</h2><div className="mb-6 grid gap-3 sm:grid-cols-2"><Button asChild size="xl"><Link to="/crear-ruta"><Plus />Crear ruta</Link></Button><Button asChild size="xl" variant="outline"><Link to="/crear-ruta" search={{ importar: true }}><Upload />Importar ruta desde CSV</Link></Button><Button asChild size="xl" variant="outline"><Link to="/cuentas" search={{ nuevo: true }}><UserPlus />Añadir chófer</Link></Button></div>{!routes.length ? <div className="empty-state"><div className="empty-state-icon"><RouteIcon /></div><h3 className="text-xl font-bold">Aún no hay rutas</h3><p className="mt-2 text-muted-foreground">Sin rutas de reparto registradas.</p></div> : <div className="space-y-3">{routes.map((r) => <Link key={r.id} to="/ruta-admin/$id" params={{ id: r.id }} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4"><div className="flex-1"><b className="block text-lg">{r.fecha.split('-').reverse().join('/')}</b><span>{users.find((u) => u.id === r.chofer_id)?.nombre || 'Chófer'} · {r.matricula || 'Sin matrícula'}</span><span className="mt-2 block text-sm font-bold text-primary">{r.estado.replace('_',' ')}</span></div><ChevronRight /></Link>)}</div>}</CapShell>;
}