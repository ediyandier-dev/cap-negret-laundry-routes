// Local-first store: reads come from cache when offline, writes are queued and synced later.
import { supabase } from "@/integrations/supabase/client";

type Table = "clientes" | "repartos" | "jornadas" | "fotos" | "rutas" | "paradas";
export type Op =
  | { id: string; kind: "upsert"; table: Table; row: Record<string, unknown>; onConflict?: string }
  | { id: string; kind: "delete"; table: Table; rowId: string }
  | { id: string; kind: "update"; table: Table; rowId: string; row: Record<string, unknown> }
  | { id: string; kind: "photo"; path: string; dataUrl: string; foto: Record<string, unknown>; previousPath?: string | undefined }
  | { id: string; kind: "photo-delete"; rowId: string; path: string };

let owner = "";
export function setLocalOwner(userId: string) { owner = userId; }
const prefix = () => `rl:${owner}:`;
const queueKey = () => prefix() + "queue";
const isBrowser = () => typeof window !== "undefined";

export function cacheGet<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const v = localStorage.getItem(prefix() + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function cacheSet(key: string, value: unknown) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(prefix() + key, JSON.stringify(value));
  } catch {
    throw new Error("Memoria local llena. No se pudo guardar.");
  }
}

export function getQueue(): Op[] {
  if (!isBrowser()) return [];
  try {
    return JSON.parse(localStorage.getItem(queueKey()) || "[]");
  } catch {
    return [];
  }
}
function setQueue(q: Op[]) {
  localStorage.setItem(queueKey(), JSON.stringify(q));
  window.dispatchEvent(new CustomEvent("rl:queue", { detail: q.length }));
}

type PendingOp = Op extends infer O ? O extends Op ? Omit<O, "id"> : never : never;
export function enqueue(op: PendingOp) {
  const q = getQueue();
  if (!owner) throw new Error("Inicia sesión para guardar");
  const secured = op.kind === "upsert" ? { ...op, row: { ...op.row, user_id: owner } } : op.kind === "photo" ? { ...op, foto: { ...op.foto, user_id: owner } } : op;
  q.push({ ...secured, id: crypto.randomUUID() } as Op);
  setQueue(q);
  void flush();
}

function dataUrlToBlob(dataUrl: string) {
  const [meta, b64] = dataUrl.split(",");
  if (!meta || !b64) throw new Error("Foto no válida");
  const mime = meta.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

let flushing = false;
export async function flush(): Promise<void> {
  if (!isBrowser() || flushing || !navigator.onLine || !owner) return;
  flushing = true;
  const syncOwner = owner;
  const syncKey = queueKey();
  try {
    let q = getQueue();
    while (q.length) {
      if (owner !== syncOwner) break;
      const { data: session } = await supabase.auth.getSession();
      if (session.session?.user.id !== syncOwner) break;
      const op = q[0];
      if (!op) break;
      let error: unknown = null;
      if (op.kind === "upsert") {
        ({ error } = await supabase
          .from(op.table)
          .upsert(op.row as never, op.onConflict ? { onConflict: op.onConflict } : undefined));
      } else if (op.kind === "update") {
        const result = await supabase.from(op.table).update(op.row as never).eq('id', op.rowId).select('id');
        error = result.error || (!result.data?.length ? new Error('El cambio no pudo guardarse: revisa el acceso a la ruta') : null);
      } else if (op.kind === "delete") {
        ({ error } = await supabase.from(op.table).delete().eq("id", op.rowId));
      } else if (op.kind === 'photo-delete') {
        ({ error } = await supabase.from('fotos').delete().eq('id', op.rowId));
        if (!error) ({ error } = await supabase.storage.from('fotos').remove([op.path]));
      } else {
        const up = await supabase.storage
          .from("fotos")
          .upload(op.path, dataUrlToBlob(op.dataUrl), { upsert: true, contentType: "image/jpeg" });
        error = up.error;
        if (!error) ({ error } = await supabase.from("fotos").upsert(op.foto as never, { onConflict: 'id' }));
        if (!error && op.previousPath) ({ error } = await supabase.storage.from('fotos').remove([op.previousPath]));
      }
      if (error) {
        console.warn("Sync error", error);
        window.dispatchEvent(new CustomEvent('rl:sync-error', { detail: error instanceof Error ? error.message : (error as { message?: string }).message || 'No se pudo sincronizar' }));
        // Never discard unsynchronised work, including validation failures.
        break;
      }
      if (owner !== syncOwner) {
        const oldQueue = JSON.parse(localStorage.getItem(syncKey) || '[]') as Op[];
        localStorage.setItem(syncKey, JSON.stringify(oldQueue.filter((x) => x.id !== op.id)));
        break;
      }
      q = getQueue().filter((x) => x.id !== op.id);
      setQueue(q);
    }
  } finally {
    flushing = false;
    window.dispatchEvent(new Event('rl:synced'));
  }
}

if (isBrowser()) {
  window.addEventListener("online", () => void flush());
  setInterval(() => void flush(), 30000);
}
