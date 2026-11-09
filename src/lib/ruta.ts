import type { Cliente, Reparto } from "./data";

/** Groups clients by zone; zones appear in the order of their first client in the route. */
export function agruparPorZona(clientes: Cliente[]): [string, Cliente[]][] {
  const sorted = [...clientes].sort((a, b) => a.orden - b.orden);
  const map = new Map<string, Cliente[]>();
  for (const c of sorted) {
    const z = c.zona?.trim() ?? "";
    if (!map.has(z)) map.set(z, []);
    map.get(z)!.push(c);
  }
  return Array.from(map.entries());
}

export function totales(rs: Reparto[]) {
  return rs.reduce(
    (t, r) => ({
      sc: t.sc + (r.salen_carros || 0),
      ss: t.ss + (r.salen_sacas || 0),
      ce: t.ce + (r.entran_carros || 0),
      se: t.se + (r.entran_sacas || 0),
    }),
    { sc: 0, ss: 0, ce: 0, se: 0 },
  );
}

export function horaCorta(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

const SI = ["si", "sí", "s", "x", "1", "true", "yes", "verdadero"];
export const esSi = (v: unknown) => SI.includes(String(v ?? "").trim().toLowerCase());
