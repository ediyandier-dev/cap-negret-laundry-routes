import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { setLocalOwner, flush } from "@/lib/offline";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // getSession works offline (cached locally), so the driver can keep working without coverage
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/auth" });
    if (navigator.onLine) {
      const verified = await supabase.auth.getUser();
      if (verified.error && !/fetch|network/i.test(verified.error.message)) throw redirect({ to: "/auth" });
    }
    setLocalOwner(data.session.user.id);
    void flush();
  },
  component: () => <Outlet />,
});
