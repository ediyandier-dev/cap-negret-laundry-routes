import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Papa from "papaparse";
import { Plus, Search, Upload, GripVertical, Pencil, Trash2, X, Users, Power } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getClientes, saveCliente, saveClientesBulk, deleteCliente, type Cliente } from "@/lib/data";
import { esSi } from "@/lib/ruta";

export const Route = createFileRoute("/_authenticated/clientes")({
  head: () => ({ meta: [
    { title: "Clientes · Reparto Lavandería" },
    { name: "description", content: "Gestiona los clientes y el orden de tu ruta de lavandería." },
    { property: "og:title", content: "Clientes · Reparto Lavandería" },
    { property: "og:description", content: "Gestiona los clientes y el orden de tu ruta de lavandería." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: ClientesPage,
});

function ClientesPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [zona, setZona] = useState("");
  const [edit, setEdit] = useState<Cliente | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  useEffect(() => { void getClientes().then((cs) => { setClientes(cs); setLoading(false); }); }, []);
  const zonas = useMemo(() => [...new Set(clientes.map((c) => c.zona).filter(Boolean))].sort(), [clientes]);
  const lista = clientes.filter((c) => (!zona || c.zona === zona) && `${c.nombre} ${c.zona}`.toLocaleLowerCase("es").includes(busqueda.toLocaleLowerCase("es")));
  function nuevo() {
    setEdit({ id: crypto.randomUUID(), nombre: "", zona: "", hora_apertura: "", hora_recogida: "", codigo_acceso: "", tiene_llaves: false, papel: false, notas: "", orden: Math.max(-1, ...clientes.map((c) => c.orden)) + 1, activo: true });
  }
  function guardar(c: Cliente) {
    saveCliente(c);
    setClientes((cs) => [...cs.filter((x) => x.id !== c.id), c].sort((a,b) => a.orden - b.orden));
    setEdit(null);
    toast.success("Cliente guardado");
  }
  async function importar(file: File | undefined) {
    if (!file) return;
    const result = Papa.parse<Record<string, string>>(await file.text(), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, "_") });
    if (result.errors.length) { toast.error("CSV no válido. Revisa las columnas y los separadores."); return; }
    const cs: Cliente[] = result.data.filter((r) => r["nombre"]?.trim()).map((r, i) => ({
      id: crypto.randomUUID(), nombre: r["nombre"]?.trim() ?? "", zona: r["zona"] ?? "", hora_apertura: r["hora_apertura"] ?? "", hora_recogida: r["hora_recogida"] ?? "", codigo_acceso: r["codigo_acceso"] ?? "", tiene_llaves: esSi(r["tiene_llaves"]), papel: esSi(r["papel"]), notas: r["notas"] ?? "", orden: Math.max(-1, ...clientes.map((c) => c.orden)) + i + 1, activo: r["activo"] ? esSi(r["activo"]) : true,
    }));
    if (!cs.length) { toast.error("No hay clientes. El CSV debe incluir la columna nombre."); return; }
    if (!confirm(`¿Importar ${cs.length} clientes nuevos?`)) return;
    saveClientesBulk(cs); setClientes((p) => [...p, ...cs]); toast.success(`${cs.length} clientes importados`);
  }
  return <AppShell title="Clientes">
    <div className="mb-4 flex items-center justify-between gap-3">
      <div><h1 className="text-2xl font-black">Mis clientes</h1><p className="text-sm text-muted-foreground">{clientes.filter((c) => c.activo).length} activos · {clientes.length} en total</p></div>
      <Button size="xl" onClick={nuevo}><Plus /> Añadir</Button>
    </div>
    <div className="relative mb-2"><Search className="absolute left-3 top-4 h-5 w-5 text-muted-foreground" /><Input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar cliente…" aria-label="Buscar cliente" className="h-14 pl-10 text-lg" /></div>
    <div className="mb-4 flex gap-2">
      <select aria-label="Filtrar por zona" value={zona} onChange={(e) => setZona(e.target.value)} className="h-12 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-base"><option value="">Todas las zonas</option>{zonas.map((z) => <option key={z}>{z}</option>)}</select>
      <Button variant="outline" className="h-12" asChild><label><Upload /> CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { void importar(e.target.files?.[0]); e.target.value = ""; }} /></label></Button>
    </div>
    {loading ? <p className="py-10 text-center text-muted-foreground">Cargando…</p> : !clientes.length ? <div className="empty-state"><div className="empty-state-icon"><Users /></div><h2 className="text-xl font-bold">Tu lista está vacía</h2><p className="mt-2 text-muted-foreground">Añade tu primer cliente</p><Button size="xl" className="mt-5" onClick={nuevo}><Plus /> Nuevo cliente</Button></div> : !lista.length ? <p className="py-10 text-center text-muted-foreground">No hay clientes que coincidan.</p> :
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
        if (!over || active.id === over.id) return;
        const a = clientes.findIndex((c) => c.id === active.id); const b = clientes.findIndex((c) => c.id === over.id);
        if (a < 0 || b < 0) return;
        const next = arrayMove(clientes, a, b).map((c, i) => ({ ...c, orden: i }));
        setClientes(next); saveClientesBulk(next);
      }}><SortableContext items={lista.map((c) => c.id)} strategy={verticalListSortingStrategy}><div className="space-y-2">{lista.map((c) => <ClienteFila key={c.id} c={c} editar={() => setEdit(c)} activar={() => guardar({ ...c, activo: !c.activo })} borrar={() => {
        if (!confirm(`¿Borrar ${c.nombre} y sus repartos? Esta acción no se puede deshacer. Para conservar el historial, desactiva el cliente.`)) return;
        deleteCliente(c.id); setClientes((p) => p.filter((x) => x.id !== c.id)); toast.success("Cliente borrado");
      }} />)}</div></SortableContext></DndContext>}
    {edit && <ClienteForm value={edit} onSave={guardar} close={() => setEdit(null)} zonas={zonas} />}
  </AppShell>;
}

function ClienteFila({ c, editar, activar, borrar }: { c: Cliente; editar: () => void; activar: () => void; borrar: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: c.id });
  return <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`flex items-center gap-2 rounded-lg border border-border bg-card p-2 ${c.activo ? "" : "opacity-60"}`}>
    <Button {...attributes} {...listeners} variant="ghost" size="icon" className="h-12 shrink-0 touch-none" aria-label={`Reordenar ${c.nombre}`} title="Reordenar"><GripVertical /></Button>
    <div className="min-w-0 flex-1"><div className="break-words text-base font-bold">{c.nombre}</div><div className="text-sm text-muted-foreground">{c.zona || "Sin zona"}{!c.activo && " · Inactivo"}</div></div>
    <div className="flex shrink-0"><Button variant="ghost" size="icon" className="h-12" onClick={editar} title="Editar" aria-label={`Editar ${c.nombre}`}><Pencil /></Button><Button variant="ghost" size="icon" className="h-12" onClick={activar} title={c.activo ? "Desactivar" : "Activar"} aria-label={`${c.activo ? "Desactivar" : "Activar"} ${c.nombre}`}><Power /></Button><Button variant="ghost" size="icon" className="h-12 text-destructive" onClick={borrar} title="Borrar" aria-label={`Borrar ${c.nombre}`}><Trash2 /></Button></div>
  </div>;
}

function ClienteForm({ value, onSave, close, zonas }: { value: Cliente; onSave: (c: Cliente) => void; close: () => void; zonas: string[] }) {
  const [c, setC] = useState(value);
  const patch = (v: Partial<Cliente>) => setC((p) => ({ ...p, ...v }));
  return <div className="fixed inset-0 z-40 flex justify-center bg-header/60"><form onSubmit={(e) => { e.preventDefault(); onSave({ ...c, nombre: c.nombre.trim(), zona: c.zona.trim() }); }} className="flex h-full w-full max-w-xl flex-col bg-background">
    <div className="flex items-center justify-between border-b border-border bg-card p-4"><h2 className="text-xl font-bold">{value.nombre ? "Editar cliente" : "Nuevo cliente"}</h2><Button type="button" variant="ghost" size="icon" aria-label="Cerrar" onClick={close}><X /></Button></div>
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      <label className="block font-bold">Nombre del cliente<Input autoFocus required value={c.nombre} onChange={(e) => patch({ nombre: e.target.value })} className="mt-1 h-12 text-lg" /></label>
      <label className="block font-bold">Zona<Input list="zonas" value={c.zona} onChange={(e) => patch({ zona: e.target.value })} className="mt-1 h-12 text-lg" /><datalist id="zonas">{zonas.map((z) => <option key={z} value={z} />)}</datalist></label>
      <div className="grid grid-cols-2 gap-3"><label className="font-bold">H. apertura<Input type="time" value={c.hora_apertura ?? ""} onChange={(e) => patch({ hora_apertura: e.target.value })} className="mt-1 h-12" /></label><label className="font-bold">H. recogida<Input type="time" value={c.hora_recogida ?? ""} onChange={(e) => patch({ hora_recogida: e.target.value })} className="mt-1 h-12" /></label></div>
      <label className="block font-bold">Código de acceso<Input value={c.codigo_acceso ?? ""} onChange={(e) => patch({ codigo_acceso: e.target.value })} className="mt-1 h-12 text-lg" /></label>
      <div className="space-y-2">{([ ["tiene_llaves", "Tenemos llaves (Ll)"], ["papel", "Solo papel (Pa)"], ["activo", "Cliente activo"] ] as const).map(([k, label]) => <label key={k} className="flex h-12 items-center gap-3 font-bold"><input type="checkbox" className="h-6 w-6 accent-primary" checked={c[k]} onChange={(e) => patch({ [k]: e.target.checked })} />{label}</label>)}</div>
      <label className="block font-bold">Notas<Textarea value={c.notas ?? ""} onChange={(e) => patch({ notas: e.target.value })} className="mt-1 min-h-24 text-lg" /></label>
      <label className="block font-bold">Orden en la ruta<Input type="number" min={0} step={1} required value={c.orden} onChange={(e) => patch({ orden: Number(e.target.value) })} className="mt-1 h-12" /></label>
    </div>
    <div className="border-t border-border bg-card p-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]"><Button size="xl" type="submit" className="w-full">Guardar cliente</Button></div>
  </form></div>;
}