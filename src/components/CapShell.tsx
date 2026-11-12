import { Link, useNavigate, useLocation } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Truck, Users, Route, UserRoundCog, LogOut , CarFront, FileSignature } from 'lucide-react';
import { Button } from './ui/button';
import { SyncBadge } from './AppShell';
import { supabase } from '@/integrations/supabase/client';
import { miPerfil, type Usuario } from '@/lib/cap';
import { RouteNotifications } from './RouteNotifications';
import { toast } from 'sonner';
import { isDriverSection } from '@/lib/driver-access';
import logo from '@/assets/cap-negret-logo.png.asset.json';
export function CapShell({ children, title }: { children: ReactNode; title: string }) {
  const [user, setUser] = useState<Usuario | null>(null);
  const navigate = useNavigate(); const queryClient = useQueryClient();
  const location = useLocation();
  const driverSection = isDriverSection(location.pathname);
  useEffect(() => { void miPerfil().then(setUser); }, []);
  useEffect(() => { const show = (event: Event) => toast.error((event as CustomEvent<string>).detail); window.addEventListener('rl:sync-error', show); return () => window.removeEventListener('rl:sync-error', show); }, []);
  return <div className="mx-auto min-h-screen max-w-3xl bg-background pb-28">
    <header className="sticky top-0 z-20 bg-primary px-4 py-3 text-primary-foreground"><div className="flex items-center gap-3"><img src="/icon-512.png" alt="" width={44} height={44} className="rounded-md" /><div className="min-w-0 flex-1"><div className="text-xs font-bold opacity-80">CAP NEGRET REPARTO</div><h1 className="break-words text-xl font-black">{title}</h1></div>{user?.rol === 'admin' && <RouteNotifications />}<Button variant="header" size="icon" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={async () => { await queryClient.cancelQueries(); queryClient.clear(); await supabase.auth.signOut(); navigate({ to: '/auth', replace: true }); }}><LogOut /></Button></div><div className="mt-2 flex justify-between text-xs"><span>{user?.nombre.trim() || 'Sin nombre'} · {user?.rol === 'admin' ? 'Administrador' : 'Chófer'}</span><SyncBadge /></div></header>
    <main className="p-4">{children}</main>
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto flex max-w-3xl justify-around border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
      {user?.rol === 'admin' && !driverSection ? <><Link to="/admin" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><Route />Rutas</Link><Link to="/clientes" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><Users />Clientes</Link><Link to="/cuentas" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><UserRoundCog />Cuentas</Link><Link to="/vehiculos" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><CarFront />Vehículos</Link><Link to="/nominas" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><FileSignature />Nóminas</Link><Link to="/chofer" className="cap-nav"><Truck />Repartidor</Link></> : <><Link to="/chofer" className="cap-nav"><Truck />Mis rutas</Link><Link to="/mis-nominas" className="cap-nav" activeProps={{ className: 'text-primary bg-secondary' }}><FileSignature />Nóminas</Link>{user?.rol === 'admin' && <Link to="/admin" className="cap-nav"><UserRoundCog />Administración</Link>}</>}
    </nav>
  </div>;
}