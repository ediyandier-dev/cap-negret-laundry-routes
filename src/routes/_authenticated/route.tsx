import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { miPerfil } from '@/lib/cap';
import { supabase } from "@/integrations/supabase/client";
import { setLocalOwner, flush } from "@/lib/offline";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // getSession works offline (cached locally), so the driver can keep working without coverage
    const { data } = await supabase.auth.getSession();
    const como = ['/admin', '/clientes', '/cuentas', '/crear-ruta', '/ruta-admin', '/nominas', '/vehiculos'].some((p) => location.pathname.startsWith(p)) ? 'admin' as const : 'chofer' as const;
    if (!data.session) throw redirect({ to: "/auth", search: { como } });
    if (navigator.onLine) {
      const verified = await supabase.auth.getUser();
      if (verified.error && !/fetch|network/i.test(verified.error.message)) throw redirect({ to: "/auth", search: { como } });
    }
    setLocalOwner(data.session.user.id);
    const profile = await miPerfil();
    const adminPages = ['/admin', '/clientes', '/cuentas', '/crear-ruta', '/ruta-admin'];
    if (profile?.rol !== 'admin' && adminPages.some((p) => location.pathname.startsWith(p))) throw redirect({ to: '/chofer' });
    if (location.pathname === '/ruta' || location.pathname === '/historial' || location.pathname.startsWith('/reparto/')) throw redirect({ to: profile?.rol === 'admin' ? '/admin' : '/chofer' });
    void flush();
  },
  component: () => <Outlet />,
});
