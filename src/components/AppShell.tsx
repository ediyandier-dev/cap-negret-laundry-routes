import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, History, Users, Wifi, WifiOff, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { getQueue, flush } from "@/lib/offline";

export function useSyncStatus() {
  const [online, setOnline] = useState(true);
  const [pend, setPend] = useState(0);
  useEffect(() => {
    setOnline(navigator.onLine);
    setPend(getQueue().length);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    const q = (e: Event) => setPend((e as CustomEvent<number>).detail);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("rl:queue", q);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("rl:queue", q);
    };
  }, []);
  return { online, pend };
}

export function SyncBadge() {
  const { online, pend } = useSyncStatus();
  if (!online)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
        <WifiOff className="h-4 w-4" /> Sin conexión{pend ? ` · ${pend}` : ""}
      </span>
    );
  if (pend)
    return (
      <Button variant="header" onClick={() => flush()} className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">
        <RefreshCw className="h-4 w-4 animate-spin" /> Sincronizando {pend}
      </Button>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-header-foreground/10 px-3 py-1 text-sm font-bold">
      <Wifi className="h-4 w-4" /> Al día
    </span>
  );
}

export function AppShell({ title, right, children, footer }: { title: ReactNode; right?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col bg-background">
      <header className="sticky top-0 z-20 bg-header px-4 pb-3 pt-[max(env(safe-area-inset-top),0.75rem)] text-header-foreground">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1 text-xl font-black leading-tight">{title}</div>
          <div className="flex shrink-0 items-center gap-2">{right ?? <SyncBadge />}</div>
        </div>
      </header>
      <main className="flex-1 px-3 pb-44 pt-3">{children}</main>
      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-xl">
        {footer}
        <nav className="grid grid-cols-3 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]">
          <NavItem to="/ruta" icon={<CalendarDays />} label="Ruta" />
          <NavItem to="/clientes" icon={<Users />} label="Clientes" />
          <NavItem to="/historial" icon={<History />} label="Historial" />
        </nav>
      </div>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: "/ruta" | "/clientes" | "/historial"; icon: ReactNode; label: string }) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-1 py-3 text-sm font-bold text-muted-foreground [&_svg]:h-6 [&_svg]:w-6"
      activeProps={{ className: "text-primary bg-secondary" }}
    >
      {icon}
      {label}
    </Link>
  );
}
