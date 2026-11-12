import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { createFileRoute, Link } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { Plus, Upload, ChevronRight, Route as RouteIcon, UserPlus, Search } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { metadata, rutas, usuarios, rutasPorMes, clientesDeRutas } from '@/lib/cap';
import { supabase } from '@/integrations/supabase/client';
import { routeStage } from '@/lib/timing';
import { RouteEditor } from './crear-ruta';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { getClientes } from '@/lib/data';
import { vehiculos } from '@/lib/cap';
const routesQuery = queryOptions({ queryKey: ['rutas'], queryFn: rutas });
const clientsQuery = queryOptions({ queryKey: ['clientes'], queryFn: getClientes });
const vehiclesQuery = queryOptions({ queryKey: ['vehiculos'], queryFn: vehiculos });
const usersQuery = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
const routeClientsQuery = queryOptions({ queryKey: ['clientes-rutas'], queryFn: clientesDeRutas });
export const Route = createFileRoute('/_authenticated/admin')({ head: () => metadata('Administración','Crea y envía rutas a los chóferes.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(routesQuery), context.queryClient.ensureQueryData(usersQuery), context.queryClient.ensureQueryData(clientsQuery), context.queryClient.ensureQueryData(vehiclesQuery), context.queryClient.ensureQueryData(routeClientsQuery)]); }, component: AdminPage });
function AdminPage() {
  const [importOpen, setImportOpen] = useState(false);
  const [fecha,setFecha]=useState(''); const [chofer,setChofer]=useState('');
  const { data: routes, refetch } = useSuspenseQuery(routesQuery); const { data: users } = useSuspenseQuery(usersQuery);
  useEffect(()=>{const channel=supabase.channel(`admin-routes-${crypto.randomUUID()}`).on('postgres_changes',{event:'*',schema:'public',table:'rutas'},()=>{void refetch();}).subscribe();const timer=setInterval(()=>void refetch(),30000);return()=>{clearInterval(timer);void supabase.removeChannel(channel);};},[refetch]);
  return <CapShell title="Administración"><h2 className="mb-4 text-2xl font-black">Rutas de reparto</h2><div className="mb-6 grid gap-3 sm:grid-cols-2"><Button asChild size="xl"><Link to="/crear-ruta"><Plus />Crear ruta</Link></Button><Button size="xl" variant="outline" onClick={() => setImportOpen(true)}><Upload />Importar ruta</Button><Button asChild size="xl" variant="outline"><Link to="/cuentas" search={{ nuevo: true }}><UserPlus />Añadir chófer</Link></Button></div><div className="mb-4 grid gap-2 sm:grid-cols-2"><Input type="date" aria-label="Filtrar por fecha" value={fecha} onChange={(e)=>setFecha(e.target.value)} className="h-12"/><select aria-label="Filtrar por chófer" value={chofer} onChange={(e)=>setChofer(e.target.value)} className="h-12 rounded-md border border-input bg-card px-3"><option value="">Todos los chóferes</option>{users.filter((u)=>u.rol==='chofer').map((u)=><option key={u.id} value={u.id}>{u.nombre.trim() || 'Sin nombre'}</option>)}</select></div>{!routes.length ? <div className="empty-state"><div className="empty-state-icon"><RouteIcon /></div><h3 className="text-xl font-bold">Aún no hay rutas</h3><p className="mt-2 text-muted-foreground">Sin rutas de reparto registradas.</p></div> : <div>{rutasPorDia(routes.filter((r)=>(!fecha||r.fecha===fecha)&&(!chofer||r.chofer_id===chofer))).map(([dia, rs]) => <section key={dia} className="mb-5"><h3 className="mb-2 text-sm font-black uppercase tracking-wide text-primary capitalize">{diaLargo(dia)}</h3><div className="space-y-3">{rs.map((r) => <Link key={r.id} to="/ruta-admin/$id" params={{ id: r.id }} className="flex items-center gap-3 rounded-lg border border-border bg-card p-4"><div className="flex-1"><b className="block text-lg">{r.fecha.split('-').reverse().join('/')}</b><span>{users.find((u) => u.id === r.chofer_id)?.nombre || 'Chófer'} · {r.matricula || 'Sin matrícula'}</span><span className="mt-2 block text-sm font-bold text-primary">{routeStage(r)}</span></div><ChevronRight /></Link>)}</div></section>)}</div>}<Dialog open={importOpen} onOpenChange={setImportOpen}><DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto p-4" aria-describedby={undefined}><DialogTitle>Importar ruta</DialogTitle>{importOpen && <RouteEditor importar />}</DialogContent></Dialog></CapShell>;
}