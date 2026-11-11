import { normalizarCliente } from './route-csv';

type Ordered = { cliente: string; orden: number };
type Learned = { nombre: string; orden_entrega?: number | null };

/** Sort rows by each client's last recorded delivery order; unknown clients keep their place at the end. */
export function ordenarPorEntrega<T extends Ordered>(rows: T[], clientes: Learned[]): T[] {
  const map = new Map(clientes.filter((c) => c.orden_entrega != null).map((c) => [normalizarCliente(c.nombre), c.orden_entrega as number]));
  return rows
    .map((r, i) => ({ r, i, k: map.get(normalizarCliente(r.cliente)) }))
    .sort((a, b) => (a.k ?? Infinity) - (b.k ?? Infinity) || a.i - b.i)
    .map(({ r }, i) => ({ ...r, orden: i + 1 }));
}
