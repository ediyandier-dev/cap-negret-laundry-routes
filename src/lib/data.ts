import { supabase } from "@/integrations/supabase/client";
import { cacheGet, cacheSet, enqueue, getQueue } from "./offline";

export type Cliente = {
  id: string;
  nombre: string;
  zona: string;
  hora_apertura: string | null;
  hora_recogida: string | null;
  codigo_acceso: string | null;
  tiene_llaves: boolean;
  papel: boolean;
  notas: string | null;
  orden: number;
  activo: boolean;
  telefono?: string;
  direccion?: string;
};

export type Reparto = {
  id: string;
  fecha: string;
  cliente_id: string;
  recogida: boolean;
  papel: boolean;
  salen_carros: number;
  salen_sacas: number;
  entran_carros: number;
  entran_sacas: number;
  observaciones: string | null;
  hecho: boolean;
};

export type Jornada = {
  fecha: string;
  hora_salida: string | null;
  hora_llegada: string | null;
  matricula: string | null;
  chofer: string | null;
};

export type Foto = {
  id: string;
  reparto_id: string;
  tipo: "entregado" | "recogido";
  url: string;
  fecha_hora: string;
  preview?: string | null | undefined;
};

export function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const pending = (table: string) =>
  getQueue().some((o) => (o.kind === "photo" || o.kind === 'photo-delete' ? table === "fotos" : o.table === table));

const strip = <T extends Record<string, unknown>>(r: T) => {
  const { user_id: _u, created_at: _c, updated_at: _up, preview: _p, ...rest } = r as Record<string, unknown>;
  return rest;
};

// ---------- Clientes ----------
export async function getClientes(): Promise<Cliente[]> {
  const cached = cacheGet<Cliente[]>("clientes", []);
  if (pending("clientes") || !navigator.onLine) return cached;
  const { data, error } = await supabase.from("clientes").select("*").order("orden");
  if (error || !data) return cached;
  cacheSet("clientes", data);
  return data as Cliente[];
}

export function saveCliente(c: Cliente) {
  const list = cacheGet<Cliente[]>("clientes", []);
  const i = list.findIndex((x) => x.id === c.id);
  if (i >= 0) list[i] = c;
  else list.push(c);
  list.sort((a, b) => a.orden - b.orden);
  cacheSet("clientes", list);
  enqueue({ kind: "upsert", table: "clientes", row: strip(c) });
}

export function saveClientesBulk(cs: Cliente[]) {
  const list = cacheGet<Cliente[]>("clientes", []);
  for (const c of cs) {
    const i = list.findIndex((x) => x.id === c.id);
    if (i >= 0) list[i] = c;
    else list.push(c);
  }
  list.sort((a, b) => a.orden - b.orden);
  cacheSet("clientes", list);
  for (const c of cs) enqueue({ kind: "upsert", table: "clientes", row: strip(c) });
}

export function deleteCliente(id: string) {
  cacheSet(
    "clientes",
    cacheGet<Cliente[]>("clientes", []).filter((c) => c.id !== id),
  );
  enqueue({ kind: "delete", table: "clientes", rowId: id });
}

// ---------- Repartos ----------
export async function getRepartos(fecha: string): Promise<Reparto[]> {
  const key = "repartos:" + fecha;
  const cached = cacheGet<Reparto[]>(key, []);
  if (pending("repartos") || !navigator.onLine) return cached;
  const { data, error } = await supabase.from("repartos").select("*").eq("fecha", fecha);
  if (error || !data) return cached;
  cacheSet(key, data);
  return data as Reparto[];
}

export function nuevoReparto(fecha: string, c: Cliente): Reparto {
  return {
    id: crypto.randomUUID(),
    fecha,
    cliente_id: c.id,
    recogida: false,
    papel: c.papel,
    salen_carros: 0,
    salen_sacas: 0,
    entran_carros: 0,
    entran_sacas: 0,
    observaciones: null,
    hecho: false,
  };
}

export function saveReparto(r: Reparto) {
  const key = "repartos:" + r.fecha;
  const list = cacheGet<Reparto[]>(key, []);
  const i = list.findIndex((x) => x.cliente_id === r.cliente_id);
  if (i >= 0) list[i] = r;
  else list.push(r);
  cacheSet(key, list);
  enqueue({
    kind: "upsert",
    table: "repartos",
    row: { ...strip(r), updated_at: new Date().toISOString() },
    onConflict: "fecha,cliente_id",
  });
}

export async function getFechasHistorial(): Promise<string[]> {
  if (!navigator.onLine) return cacheGet<string[]>("fechas", []);
  const { data } = await supabase.from("repartos").select("fecha").order("fecha", { ascending: false }).limit(1000);
  const fechas = Array.from(new Set((data ?? []).map((d) => d.fecha as string)));
  cacheSet("fechas", fechas);
  return fechas;
}

export async function getRepartosCliente(clienteId: string): Promise<Reparto[]> {
  const { data } = await supabase
    .from("repartos")
    .select("*")
    .eq("cliente_id", clienteId)
    .order("fecha", { ascending: false })
    .limit(200);
  return (data ?? []) as Reparto[];
}

// ---------- Jornada ----------
export async function getJornada(fecha: string): Promise<Jornada> {
  const key = "jornada:" + fecha;
  const empty: Jornada = {
    fecha,
    hora_salida: null,
    hora_llegada: null,
    matricula: cacheGet<string | null>("ultima_matricula", null),
    chofer: cacheGet<string | null>("ultimo_chofer", null),
  };
  const cached = cacheGet<Jornada | null>(key, null);
  if (pending("jornadas") || !navigator.onLine) return cached ?? empty;
  const { data } = await supabase.from("jornadas").select("*").eq("fecha", fecha).maybeSingle();
  if (data) {
    const j = strip(data) as unknown as Jornada;
    cacheSet(key, j);
    return j;
  }
  return cached ?? empty;
}

export function saveJornada(j: Jornada) {
  cacheSet("jornada:" + j.fecha, j);
  if (j.matricula) cacheSet("ultima_matricula", j.matricula);
  if (j.chofer) cacheSet("ultimo_chofer", j.chofer);
  const { id: _id, ...row } = strip(j as unknown as Record<string, unknown>) as Record<string, unknown>;
  enqueue({ kind: "upsert", table: "jornadas", row, onConflict: "user_id,fecha" });
}

// ---------- Fotos ----------
export async function getFotos(repartoId: string): Promise<Foto[]> {
  const key = "fotos:" + repartoId;
  const cached = cacheGet<Foto[]>(key, []);
  if (!navigator.onLine) return cached;
  const { data } = await supabase.from("fotos").select("*").eq("reparto_id", repartoId).order("fecha_hora");
  if (!data) return cached;
  const paths = data.map((f) => f.url);
  const signed = paths.length
    ? (await supabase.storage.from("fotos").createSignedUrls(paths, 3600)).data ?? []
    : [];
  const remote = data.map((f, i) => ({ ...(f as Foto), preview: signed[i]?.signedUrl }));
  // keep local photos still waiting to upload
  const localOnly = cached.filter((c) => !remote.some((r) => r.id === c.id));
  return [...remote, ...localOnly];
}

async function compress(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo preparar la foto");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.7);
}

export async function addFoto(reparto: Reparto, tipo: Foto["tipo"], file: File): Promise<Foto> {
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id ?? "anon";
  const id = crypto.randomUUID();
  const path = `${uid}/${reparto.fecha}/${id}.jpg`;
  const dataUrl = await compress(file);
  const foto: Foto = { id, reparto_id: reparto.id, tipo, url: path, fecha_hora: new Date().toISOString() };
  const key = "fotos:" + reparto.id;
  cacheSet(key, [...cacheGet<Foto[]>(key, []), { ...foto, preview: dataUrl }]);
  enqueue({ kind: "photo", path, dataUrl, foto: { ...foto } });
  return { ...foto, preview: dataUrl };
}
