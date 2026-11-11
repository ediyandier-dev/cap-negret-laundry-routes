/** Quantities of carts/bags go in quarter steps (¼, ½, ¾). */
export const redondearCuarto = (n: number) => Math.max(0, Math.round(n * 4) / 4);
const FR: Record<number, string> = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export function fmtCantidad(n: number): string {
  const v = redondearCuarto(Number(n) || 0); const e = Math.floor(v); const f = FR[v - e];
  return f ? (e ? `${e}${f}` : f) : String(e);
}
/** Parses "2", "1,5", "0.25", "1/2", "1 1/2", "½", "1½". Returns null if invalid. */
export function parseCantidad(raw: string | undefined): number | null {
  let s = (raw ?? '').trim().replace(',', '.').replace('¼', ' 1/4').replace('½', ' 1/2').replace('¾', ' 3/4').trim();
  if (!s) return 0;
  const m = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  const n = m ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : Number(s);
  if (!Number.isFinite(n) || n < 0 || Math.round(n * 4) !== n * 4) return null;
  return n;
}
