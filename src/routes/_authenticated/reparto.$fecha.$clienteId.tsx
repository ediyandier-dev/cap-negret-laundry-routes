import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Camera, Check, Minus, Plus, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SyncBadge } from "@/components/AppShell";
import {
  addFoto,
  getClientes,
  getFotos,
  getRepartos,
  nuevoReparto,
  saveReparto,
  type Cliente,
  type Foto,
  type Reparto,
} from "@/lib/data";

export const Route = createFileRoute("/_authenticated/reparto/$fecha/$clienteId")({
  head: () => ({
    meta: [
      { title: "Reparto del cliente · Cap Negret Reparto" },
      { name: "description", content: "Carros, sacas, recogida, observaciones y fotos." },
      { property: "og:title", content: "Reparto del cliente · Cap Negret Reparto" },
      { property: "og:description", content: "Carros, sacas, recogida, observaciones y fotos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DetallePage,
});

function DetallePage() {
  const { fecha, clienteId } = Route.useParams();
  const navigate = useNavigate();
  const [cliente, setCliente] = useState<Cliente | null>(null);
  const [r, setR] = useState<Reparto | null>(null);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [verFoto, setVerFoto] = useState<string | null>(null);
  const saved = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    void (async () => {
      const [cs, rs] = await Promise.all([getClientes(), getRepartos(fecha)]);
      const c = cs.find((x) => x.id === clienteId) ?? null;
      setCliente(c);
      const existing = rs.find((x) => x.cliente_id === clienteId);
      if (existing) {
        saved.current = true;
        setR(existing);
        setFotos(await getFotos(existing.id));
      } else if (c) setR(nuevoReparto(fecha, c));
    })();
  }, [fecha, clienteId]);

  function upd(patch: Partial<Reparto>, inmediato = false) {
    if (!r) return;
    const next = { ...r, ...patch };
    setR(next);
    clearTimeout(timer.current);
    const go = () => {
      saveReparto(next);
      saved.current = true;
    };
    if (inmediato) go();
    else timer.current = setTimeout(go, 400);
  }

  async function onFiles(tipo: Foto["tipo"], files: FileList | null) {
    if (!files?.length || !r) return;
    if (!saved.current) {
      saveReparto(r);
      saved.current = true;
    }
    for (const f of Array.from(files)) {
      try {
        const foto = await addFoto(r, tipo, f);
        setFotos((p) => [...p, foto]);
      } catch {
        toast.error("No se pudo guardar la foto");
      }
    }
    toast.success(files.length > 1 ? `${files.length} fotos guardadas` : "Foto guardada");
  }

  if (!cliente || !r)
    return <div className="p-8 text-center text-muted-foreground">{cliente === null ? "Cargando…" : ""}</div>;

  return (
    <div className="mx-auto min-h-screen max-w-xl bg-background pb-32">
      <header className="sticky top-0 z-20 bg-header px-3 pb-3 pt-[max(env(safe-area-inset-top),0.75rem)] text-header-foreground">
        <div className="flex items-center gap-2">
          <Button variant="header" size="stepper" asChild aria-label="Volver">
            <Link to="/ruta">
              <ArrowLeft />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xl font-black leading-tight">{cliente.nombre}</div>
            <div className="truncate text-sm opacity-80">
              {cliente.zona} · {cliente.hora_apertura || "—"}–{cliente.hora_recogida || "—"}
            </div>
          </div>
          <SyncBadge />
        </div>
        {(cliente.codigo_acceso || cliente.tiene_llaves) && (
          <div className="mt-2 flex gap-2 text-sm font-bold">
            {cliente.codigo_acceso && (
              <span className="rounded-lg bg-accent px-3 py-1 font-mono text-base text-accent-foreground">
                Código: {cliente.codigo_acceso}
              </span>
            )}
            {cliente.tiene_llaves && <span className="rounded-lg bg-header-foreground/15 px-3 py-1">Tenemos llaves</span>}
          </div>
        )}
      </header>

      <main className="space-y-4 p-3">
        {cliente.notas && (
          <div className="rounded-xl border-2 border-destructive bg-card p-3 font-bold text-destructive">{cliente.notas}</div>
        )}

        <section className="rounded-2xl bg-card p-3 shadow-card">
          <h2 className="mb-2 text-sm font-black uppercase text-muted-foreground">Salen (entregamos)</h2>
          <Contador label="Carros (SC)" value={r.salen_carros} onChange={(v) => upd({ salen_carros: v })} />
          <Contador label="Sacas (SS)" value={r.salen_sacas} onChange={(v) => upd({ salen_sacas: v })} />
        </section>
        <section className="rounded-2xl bg-card p-3 shadow-card">
          <h2 className="mb-2 text-sm font-black uppercase text-muted-foreground">Entran (recogemos)</h2>
          <Contador label="Carros (CE)" value={r.entran_carros} onChange={(v) => upd({ entran_carros: v })} />
          <Contador label="Sacas (SE)" value={r.entran_sacas} onChange={(v) => upd({ entran_sacas: v })} />
        </section>

        <section className="grid grid-cols-2 gap-2">
          <Casilla label="Recogida (R)" checked={r.recogida} onChange={(v) => upd({ recogida: v }, true)} />
          <Casilla label="Papel (Pa)" checked={r.papel} onChange={(v) => upd({ papel: v }, true)} />
        </section>

        <section className="rounded-2xl bg-card p-3 shadow-card">
          <label className="text-sm font-black uppercase text-muted-foreground" htmlFor="obs">
            Observaciones
          </label>
          <Textarea
            id="obs"
            value={r.observaciones ?? ""}
            onChange={(e) => upd({ observaciones: e.target.value })}
            className="mt-2 min-h-24 text-lg"
            placeholder="Ej.: faltan 2 sacas, albarán firmado…"
          />
        </section>

        {(["entregado", "recogido"] as const).map((tipo) => {
          const lista = fotos.filter((f) => f.tipo === tipo);
          return (
            <section key={tipo} className="rounded-2xl bg-card p-3 shadow-card">
              <label className="flex h-14 cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground">
                <Camera className="h-6 w-6" />
                Hacer foto de lo {tipo}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void onFiles(tipo, e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
              {lista.length > 0 && (
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {lista.map((f) => (
                    <button key={f.id} onClick={() => f.preview && setVerFoto(f.preview)} className="aspect-square overflow-hidden rounded-lg bg-muted">
                      {f.preview && <img src={f.preview} alt={`Foto ${tipo}`} className="h-full w-full object-cover" />}
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-xl border-t border-border bg-card p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
        {r.hecho ? (
          <Button size="xl" variant="outline" className="w-full" onClick={() => upd({ hecho: false }, true)}>
            <Undo2 /> Desmarcar como hecho
          </Button>
        ) : (
          <Button
            size="xl"
            variant="success"
            className="h-16 w-full text-xl"
            onClick={() => {
              upd({ hecho: true }, true);
              toast.success(`${cliente.nombre} hecho`);
              navigate({ to: "/ruta" });
            }}
          >
            <Check /> Marcar como hecho
          </Button>
        )}
      </div>

      {verFoto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-header/95 p-3" onClick={() => setVerFoto(null)}>
          <img src={verFoto} alt="Foto ampliada" className="max-h-full max-w-full rounded-lg" />
          <Button variant="header" size="stepper" className="absolute right-3 top-3" aria-label="Cerrar">
            <X />
          </Button>
        </div>
      )}
    </div>
  );
}

function Contador({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <span className="text-lg font-bold">{label}</span>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="stepper" aria-label={`Restar ${label}`} onClick={() => onChange(Math.max(0, value - 1))}>
          <Minus />
        </Button>
        <span className="w-12 text-center text-3xl font-black tabular-nums">{value}</span>
        <Button size="stepper" aria-label={`Sumar ${label}`} onClick={() => onChange(value + 1)}>
          <Plus />
        </Button>
      </div>
    </div>
  );
}

function Casilla({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={`flex h-16 items-center justify-center gap-2 rounded-2xl border-2 text-lg font-bold shadow-card ${
        checked ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"
      }`}
    >
      <span className={`flex h-7 w-7 items-center justify-center rounded-md border-2 ${checked ? "border-primary-foreground" : "border-foreground"}`}>
        {checked && <Check className="h-5 w-5" strokeWidth={3} />}
      </span>
      {label}
    </button>
  );
}
