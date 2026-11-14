import type { Parada } from './cap';
export function collectionPatch(p: Pick<Parada, 'recogida' | 'entran_carros' | 'entran_sacas' | 'observaciones'>) {
  return { recogida: p.recogida, entran_carros: p.entran_carros, entran_sacas: p.entran_sacas, observaciones: p.observaciones };
}
export function moveStop<T extends { id: string; orden: number }>(stops: T[], id: string, direction: -1 | 1): T[] {
  const next = [...stops], index = next.findIndex(p => p.id === id), target = index + direction;
  const current = next[index], other = next[target];
  if (!current || !other) return next;
  next[index] = other; next[target] = current;
  return next.map((p, orden) => ({ ...p, orden }));
}
export function clientMapQuery(p: { direccion: string; cliente_nombre: string; zona: string }) {
  return p.direccion.trim() || `${p.cliente_nombre} ${p.zona}`.trim();
}
