import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Check, KeyRound, FileText, PackageOpen, Play, Flag, LogOut, Clock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import {
  getClientes,
  getJornada,
  getRepartos,
  hoy,
  saveJornada,
  type Cliente,
  type Jornada,
  type Reparto,
} from "@/lib/data";
import { agruparPorZona, horaCorta, totales } from "@/lib/ruta";

export const Route = createFileRoute("/_authenticated/ruta")({
  head: () => ({
    meta: [
      { title: "Ruta del día · Cap Negret Reparto" },
      { name: "description", content: "Clientes de hoy agrupados por zona." },
      { property: "og:title", content: "Ruta del día · Cap Negret Reparto" },
      { property: "og:description", content: "Clientes de hoy agrupados por zona." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RutaPage,
});

function RutaPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fecha = hoy();
  const [clientes, setClientes] = useState<Cliente[] | null>(null);
  const [repartos, setRepartos] = useState<Reparto[]>([]);
  const [jornada, setJornada] = useState<Jornada | null>(null);

  useEffect(() => {
    void (async () => {
      const [c, r, j] = await Promise.all([getClientes(), getRepartos(fecha), getJornada(fecha)]);
      setClientes(c.filter((x) => x.activo));
      setRepartos(r);
      setJornada(j);
    })();
  }, [fecha]);

  const grupos = useMemo(() => agruparPorZona(clientes ?? []), [clientes]);
  const tot = totales(repartos);
  const hechos = repartos.filter((r) => r.hecho && clientes?.some((c) => c.id === r.cliente_id)).length;

  function updJornada(patch: Partial<Jornada>) {
    if (!jornada) return;
    const j = { ...jornada, ...patch };
    setJornada(j);
    saveJornada(j);
  }

  const fechaLarga = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  return (
    <AppShell
      title={
        <div>
          <div className="text-xs font-bold uppercase tracking-wider opacity-70">Ruta del día</div>
          <div className="capitalize">{fechaLarga}</div>
        </div>
      }
      footer={
        <div className="grid grid-cols-4 gap-1 border-t border-border bg-header px-2 py-2 text-center text-header-foreground">
          {[
            ["Salen carros", tot.sc],
            ["Salen sacas", tot.ss],
            ["Entran carros", tot.ce],
            ["Entran sacas", tot.se],
          ].map(([l, v]) => (
            <div key={l as string}>
              <div className="text-2xl font-black leading-none">{v}</div>
              <div className="mt-1 text-[11px] font-bold uppercase leading-tight opacity-75">{l}</div>
            </div>
          ))}
        </div>
      }
    >
      {jornada && (
        <section className="mb-4 space-y-3 rounded-2xl bg-card p-3 shadow-card">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-bold">
              Matrícula
              <Input
                value={jornada.matricula ?? ""}
                onChange={(e) => updJornada({ matricula: e.target.value.toUpperCase() })}
                placeholder="0000 ABC"
                className="mt-1 h-12 text-lg font-bold uppercase"
              />
            </label>
            <label className="text-sm font-bold">
              Chófer
              <Input
                value={jornada.chofer ?? ""}
                onChange={(e) => updJornada({ chofer: e.target.value })}
                placeholder="Nombre"
                className="mt-1 h-12 text-lg"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              size="xl"
              className="px-2 text-base"
              variant={jornada.hora_salida ? "secondary" : "default"}
              onClick={() => {
                if (jornada.hora_salida && !confirm("¿Volver a registrar la hora de salida?")) return;
                updJornada({ hora_salida: new Date().toISOString() });
                toast.success("Hora de salida guardada");
              }}
            >
              <Play /> {jornada.hora_salida ? horaCorta(jornada.hora_salida) : "Iniciar ruta"}
            </Button>
            <Button
              size="xl"
              className="px-2 text-base"
              variant={jornada.hora_llegada ? "secondary" : "success"}
              disabled={!jornada.hora_salida}
              onClick={() => {
                if (jornada.hora_llegada && !confirm("¿Volver a registrar la hora de llegada?")) return;
                updJornada({ hora_llegada: new Date().toISOString() });
                toast.success("Hora de llegada guardada");
              }}
            >
              <Flag /> {jornada.hora_llegada ? horaCorta(jornada.hora_llegada) : "Finalizar ruta"}
            </Button>
          </div>
          {clientes && clientes.length > 0 && (
            <div className="text-center text-sm font-bold text-muted-foreground">
              {hechos} de {clientes.length} clientes hechos
            </div>
          )}
        </section>
      )}

      {clientes === null ? (
        <p className="p-6 text-center text-muted-foreground">Cargando…</p>
      ) : clientes.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center">
          <p className="text-lg font-bold">Aún no hay clientes</p>
          <p className="mt-1 text-muted-foreground">Añádelos en la sección Clientes.</p>
          <Button asChild size="xl" className="mt-4">
            <Link to="/clientes">Ir a Clientes</Link>
          </Button>
        </div>
      ) : (
        grupos.map(([zona, cs]) => (
          <section key={zona} className="mb-4">
            <h2 className="sticky top-[68px] z-10 bg-background px-1 py-2 text-sm font-black uppercase tracking-wide text-primary">
              {zona || "Sin zona"}
            </h2>
            <div className="space-y-2">
              {cs.map((c) => {
                const r = repartos.find((x) => x.cliente_id === c.id);
                return <ClienteCard key={c.id} c={c} r={r} fecha={fecha} />;
              })}
            </div>
          </section>
        ))
      )}

      <Button variant="ghost"
        className="mx-auto mt-6 flex items-center gap-2 text-sm font-bold text-muted-foreground"
        onClick={async () => {
          await queryClient.cancelQueries();
          queryClient.clear();
          await supabase.auth.signOut();
          navigate({ to: "/auth", replace: true });
        }}
      >
        <LogOut className="h-4 w-4" /> Cerrar sesión
      </Button>
    </AppShell>
  );
}

function ClienteCard({ c, r, fecha }: { c: Cliente; r?: Reparto | undefined; fecha: string }) {
  const hecho = r?.hecho;
  return (
    <Link
      to="/reparto/$fecha/$clienteId"
      params={{ fecha, clienteId: c.id }}
      className={`flex items-stretch gap-3 rounded-2xl border-2 p-3 shadow-card transition active:scale-[0.99] ${
        hecho ? "border-success bg-success-soft" : "border-transparent bg-card"
      }`}
    >
      <div
        className={`flex w-12 shrink-0 items-center justify-center rounded-xl ${
          hecho ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"
        }`}
      >
        {hecho ? <Check className="h-7 w-7" strokeWidth={3} /> : <span className="text-lg font-black">{c.orden + 1}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-lg font-bold leading-tight">{c.nombre}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {(c.hora_apertura || c.hora_recogida) && (
            <span className="inline-flex items-center gap-1 font-bold">
              <Clock className="h-4 w-4" />
              {c.hora_apertura || "—"} – {c.hora_recogida || "—"}
            </span>
          )}
          {c.codigo_acceso && (
            <span className="rounded-md bg-header px-2 py-0.5 font-mono font-bold text-header-foreground">
              {c.codigo_acceso}
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {c.papel && <Tag icon={<FileText className="h-4 w-4" />} label="Papel" />}
          {c.tiene_llaves && <Tag icon={<KeyRound className="h-4 w-4" />} label="Llaves" />}
          {r?.recogida && <Tag icon={<PackageOpen className="h-4 w-4" />} label="Recogida" />}
        </div>
        {c.notas && <div className="mt-1 text-sm font-bold text-destructive">{c.notas}</div>}
      </div>
    </Link>
  );
}

function Tag({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">
      {icon}
      {label}
    </span>
  );
}
