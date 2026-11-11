import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Download, History, ChevronDown, ChevronUp } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getClientes, getJornada, getRepartos, getRepartosCliente, getFotos, hoy, type Cliente, type Reparto, type Jornada, type Foto } from "@/lib/data";
import { horaCorta, totales } from "@/lib/ruta";
import { exportarInforme } from "@/lib/informe";

export const Route = createFileRoute("/_authenticated/historial")({ head: () => ({ meta: [
  { title: "Historial · Cap Negret Reparto" }, { name: "description", content: "Consulta repartos anteriores y descarga informes en PDF." },
  { property: "og:title", content: "Historial · Cap Negret Reparto" }, { property: "og:description", content: "Consulta repartos anteriores y descarga informes en PDF." },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: HistorialPage });

function HistorialPage() {
  const [fecha, setFecha] = useState(hoy());
  const [clienteId, setClienteId] = useState("");
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [rs, setRs] = useState<Reparto[]>([]);
  const [j, setJ] = useState<Jornada | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { void getClientes().then(setClientes); }, []);
  useEffect(() => { let active = true; setLoading(true); void (async () => {
    const [r, jornada] = await Promise.all([clienteId ? getRepartosCliente(clienteId) : getRepartos(fecha), getJornada(fecha)]);
    if (active) { setRs(r); setJ(jornada); setLoading(false); }
  })(); return () => { active = false; }; }, [fecha, clienteId]);
  const t = totales(rs);
  return <AppShell title="Historial">
    <h1 className="mb-4 text-2xl font-black">Repartos anteriores</h1>
    <div className="mb-4 space-y-3"><label className="block font-bold">Fecha<Input aria-label="Fecha" type="date" max={hoy()} value={fecha} onChange={(e) => { setFecha(e.target.value); setClienteId(""); }} className="mt-1 h-14 text-lg" /></label><label className="block font-bold">Cliente<select aria-label="Cliente" value={clienteId} onChange={(e) => setClienteId(e.target.value)} className="mt-1 h-14 w-full rounded-md border border-input bg-card px-3"><option value="">Todos los clientes de la fecha</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></label></div>
    {!clienteId && j && <><div className="mb-3 grid grid-cols-2 gap-3 border-y border-border py-3 text-sm"><div>Salida <b>{horaCorta(j.hora_salida) || "—"}</b></div><div>Llegada <b>{horaCorta(j.hora_llegada) || "—"}</b></div><div>Matrícula <b>{j.matricula || "—"}</b></div><div>Chófer <b>{j.chofer || "—"}</b></div></div><Button variant="outline" size="xl" className="mb-4 w-full" disabled={!rs.length} onClick={() => exportarInforme(fecha, clientes.filter((c) => rs.some((r) => r.cliente_id === c.id)), rs, j)}><Download /> Descargar informe PDF</Button></>}
    {loading ? <p className="py-8 text-center text-muted-foreground">Cargando…</p> : !rs.length ? <div className="empty-state"><div className="empty-state-icon"><History /></div><h2 className="text-xl font-bold">No hay repartos</h2><p className="mt-2 text-muted-foreground">Sin registros para esta selección.</p></div> : <><div className="mb-4 grid grid-cols-4 rounded-lg bg-header py-3 text-center text-header-foreground">{[["SC",t.sc],["SS",t.ss],["CE",t.ce],["SE",t.se]].map(([l,v]) => <div key={l}><b className="block text-2xl">{v}</b><span className="text-xs">{l}</span></div>)}</div><div className="space-y-2">{rs.map((r) => <Registro key={r.id} r={r} nombre={clientes.find((c) => c.id === r.cliente_id)?.nombre || "Cliente"} />)}</div></>}
  </AppShell>;
}
function Registro({ r, nombre }: { r: Reparto; nombre: string }) {
  const [open, setOpen] = useState(false);
  const [fotos, setFotos] = useState<Foto[]>([]);
  return <article className="rounded-lg border border-border bg-card p-3"><Button variant="ghost" className="h-auto w-full justify-between whitespace-normal p-0 text-left" onClick={() => { setOpen(!open); if (!open) void getFotos(r.id).then(setFotos); }}><span><span className="block text-lg font-bold">{nombre}</span><span className="block text-sm text-muted-foreground">{r.fecha.split("-").reverse().join("/")} · {r.hecho ? "Hecho" : "Pendiente"}</span></span>{open ? <ChevronUp /> : <ChevronDown />}</Button><div className="mt-3 grid grid-cols-4 text-sm">{[["SC",r.salen_carros],["SS",r.salen_sacas],["CE",r.entran_carros],["SE",r.entran_sacas]].map(([l,v]) => <span key={l}>{l} <b>{v}</b></span>)}</div>{open && <div className="mt-3 border-t border-border pt-3"><p className="text-sm">{r.recogida && "Recogida · "}{r.papel && "Papel"}</p>{r.observaciones && <p className="mt-2 whitespace-pre-wrap">{r.observaciones}</p>}<div className="mt-3 grid grid-cols-3 gap-2">{fotos.map((f) => <a key={f.id} href={f.preview ?? undefined} target="_blank" rel="noreferrer"><img src={f.preview ?? undefined} alt={`Foto de lo ${f.tipo}`} className="aspect-square w-full rounded-md object-cover" /><span className="text-xs capitalize">{f.tipo}</span></a>)}</div>{!fotos.length && <p className="text-sm text-muted-foreground">Sin fotos</p>}</div>}</article>;
}