// Local-first store: reads come from cache when offline, writes are queued and synced later.
import { supabase } from "@/integrations/supabase/client";

type Table = "clientes" | "repartos" | "jornadas" | "fotos";
export type Op =
  | { id: string; kind: "upsert"; table: Table; row: Record<string, unknown>; onConflict?: string }
  | { id: string; kind: "delete"; table: Table; rowId: string }
  | { id: string; kind: "photo"; path: string; dataUrl: string; foto: Record<string, unknown> };

const QKEY = "rl:queue";
const isBrowser = () => typeof window !== "undefined";

export function cacheGet<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const v = localStorage.getItem("rl:" + key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function cacheSet(key: string, value: unknown) {
  if (!isBrowser()) return;
  try {
    localStorage.setItem("rl:" + key, JSON.stringify(value));
  } catch {
    /* storage full */
  }
}

export function getQueue(): Op[] {
  if (!isBrowser()) return [];
  try {
    return JSON.parse(localStorage.getItem(QKEY) || "[]");
  } catch {
    return [];
  }
}
function setQueue(q: Op[]) {
  localStorage.setItem(QKEY, JSON.stringify(q));
  window.dispatchEvent(new CustomEvent("rl:queue", { detail: q.length }));
}

export function enqueue(op: Omit<Op, "id">) {
  const q = getQueue();
  q.push({ ...op, id: crypto.randomUUID() } as Op);
  setQueue(q);
  void flush();
}

function dataUrlToBlob(dataUrl: string) {
  const [meta, b64] = dataUrl.split(",");
  const mime = meta.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

let flushing = false;
export async function flush(): Promise<void> {
  if (!isBrowser() || flushing || !navigator.onLine) return;
  flushing = true;
  try {
    let q = getQueue();
    while (q.length) {
      const op = q[0];
      let error: unknown = null;
      if (op.kind === "upsert") {
        ({ error } = await supabase
          .from(op.table)
          .upsert(op.row as never, op.onConflict ? { onConflict: op.onConflict } : undefined));
      } else if (op.kind === "delete") {
        ({ error } = await supabase.from(op.table).delete().eq("id", op.rowId));
      } else {
        const up = await supabase.storage
          .from("fotos")
          .upload(op.path, dataUrlToBlob(op.dataUrl), { upsert: true, contentType: "image/jpeg" });
        error = up.error;
        if (!error) ({ error } = await supabase.from("fotos").upsert(op.foto as never));
      }
      if (error) {
        console.warn("Sync error", error);
        // network-type failure: stop and retry later; data errors: drop to avoid blocking the queue
        const msg = String((error as { message?: string }).message ?? "");
        if (/fetch|network|Failed/i.test(msg) || !navigator.onLine) break;
      }
      q = getQueue().slice(1);
      setQueue(q);
    }
  } finally {
    flushing = false;
  }
}

if (isBrowser()) {
  window.addEventListener("online", () => void flush());
  setInterval(() => void flush(), 30000);
}
