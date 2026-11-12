import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { cacheGet, cacheSet, enqueue, getQueue } from "./offline";
import { driverRoutes } from './driver-access';
import { soloLectura } from './timing';
const Q = ['salen_carros','salen_sacas','entran_carros','entran_sacas'] as const;
/** Exposes the quarter-precision columns under the usual names. */
const conCuartos = (p: Parada): Parada => ({ ...p, salen_carros: Number(p.salen_carros_n), salen_sacas: Number(p.salen_sacas_n), entran_carros: Number(p.entran_carros_n), entran_sacas: Number(p.entran_sacas_n) });
export const aColumnas = (patch: Record<string, unknown>) => Object.fromEntries(Object.entries(patch).map(([k, v]) => [(Q as readonly string[]).includes(k) ? k + '_n' : k, v]));
export type Ruta = Database['public']['Tables']['rutas']['Row'];
export type Parada = Database['public']['Tables']['paradas']['Row'];
export type Usuario = { id: string; nombre: string; email: string; rol: 'admin' | 'chofer' };
export async function miPerfil(): Promise<Usuario | null> {
  const { data: session } = await supabase.auth.getSession();
  const id = session.session?.user.id;
  if (!id) return null;
  if (!navigator.onLine) return cacheGet<Usuario | null>('perfil', null);
  const { data, error } = await supabase.from('usuarios').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  const user = data as Usuario | null;
  cacheSet('perfil', user); return user;
}
export async function usuarios(): Promise<Usuario[]> {
  const { data, error } = await supabase.from('usuarios').select('*').order('nombre');
  if (error) throw error; return (data ?? []) as Usuario[];
}
export async function rutas(): Promise<Ruta[]> {
  if (!navigator.onLine || getQueue().some((o) => o.kind === 'update' && o.table === 'rutas')) return cacheGet<Ruta[]>('rutas', []);
  const { data, error } = await supabase.from('rutas').select('*').order('fecha', { ascending: false });
  if (error) throw error; cacheSet('rutas', data); return data ?? [];
}
export async function paradas(id: string): Promise<Parada[]> {
  if (!navigator.onLine || getQueue().some((o) => o.kind === 'update' && o.table === 'paradas')) return cacheGet<Parada[]>('paradas:'+id, []);
  const { data, error } = await supabase.from('paradas').select('*').eq('ruta_id', id).order('orden');
  if (error) throw error; const rows = (data ?? []).map(conCuartos); cacheSet('paradas:'+id, rows); return rows;
}
export async function misRutas(): Promise<Ruta[]> {
  const { data } = await supabase.auth.getSession();
  const id = data.session?.user.id;
  if (!id) return [];
  return driverRoutes(await rutas(), id);
}
/** Groups routes by day, keeping the current order (newest first). */
export function rutasPorDia(rs: Ruta[]): [string, Ruta[]][] {
  const map = new Map<string, Ruta[]>();
  for (const r of rs) {
    const list = map.get(r.fecha) ?? [];
    list.push(r);
    map.set(r.fecha, list);
  }
  return Array.from(map.entries());
}
/** "jueves, 12 de noviembre" for a YYYY-MM-DD date. */
export function diaLargo(fecha: string) {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}
/** Groups routes by month, keeping the current order (newest first). */
export function rutasPorMes(rs: Ruta[]): [string, Ruta[]][] {
  const map = new Map<string, Ruta[]>();
  for (const r of rs) {
    const key = r.fecha.slice(0, 7);
    const list = map.get(key) ?? [];
    list.push(r);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([key, list]) => [mesLargo(`${key}-01`), list] as [string, Ruta[]]);
}
/** "noviembre de 2026" for a YYYY-MM-DD date. */
export function mesLargo(fecha: string) {
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
}
/** Map of route id to its clients' names (for search). */
export async function clientesDeRutas(): Promise<Record<string, string[]>> {
  const { data: ps, error } = await supabase.from('paradas').select('ruta_id, cliente_id');
  if (error) throw error;
  const { data: cs, error: e2 } = await supabase.from('clientes').select('id, nombre');
  if (e2) throw e2;
  const nombres = new Map((cs ?? []).map((c) => [c.id as string, c.nombre as string]));
  const map: Record<string, string[]> = {};
  for (const p of ps ?? []) {
    const n = nombres.get(p.cliente_id);
    if (!n) continue;
    const list = (map[p.ruta_id] ??= []);
    if (!list.includes(n)) list.push(n);
  }
  return map;
}
export const metadata = (title: string, description: string) => ({ meta: [
  { title: `${title} · Cap Negret Reparto` }, { name: 'description', content: description },
  { property: 'og:title', content: `${title} · Cap Negret Reparto` }, { property: 'og:description', content: description },
  { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
] });

export function guardarRecogida(p: Parada, patch: Partial<Pick<Parada,'recogida'|'papel'|'pago_contado'|'entran_carros'|'entran_sacas'|'salen_carros'|'salen_sacas'|'observaciones'|'completada'|'hora_completada'|'hora_inicio'|'carros_cargados'|'sacas_cargadas'>>) {
  const ruta = cacheGet<Ruta[]>('rutas', []).find((r) => r.id === p.ruta_id);
  if (ruta && soloLectura(ruta.fecha) && cacheGet<Usuario | null>('perfil', null)?.rol !== 'admin') throw new Error('Esta ruta es de un día próximo: solo puedes verla');
  const next = { ...p, ...patch };
  const rows = cacheGet<Parada[]>('paradas:'+p.ruta_id, []);
  cacheSet('paradas:'+p.ruta_id, rows.map((r) => r.id === p.id ? next : r));
  enqueue({ kind: 'update', table: 'paradas', rowId: p.id, row: aColumnas(patch) });
  return next;
}
export function guardarEstado(r: Ruta, patch: Partial<Pick<Ruta,'estado'|'hora_salida'|'hora_llegada'|'hora_regreso'>>) {
  const next={...r,...patch};
  cacheSet('rutas', cacheGet<Ruta[]>('rutas',[]).map((x)=>x.id===r.id?next:x));
  enqueue({kind:'update',table:'rutas',rowId:r.id,row:patch});return next;
}export type Vehiculo = Database['public']['Tables']['vehiculos']['Row'];
export async function vehiculos(): Promise<Vehiculo[]> {
  if (!navigator.onLine) return cacheGet<Vehiculo[]>('vehiculos', []);
  const { data, error } = await supabase.from('vehiculos').select('*').order('matricula');
  if (error) throw error; cacheSet('vehiculos', data); return data ?? [];
}
export const nombreVehiculo = (v: Pick<Vehiculo, 'tipo' | 'matricula'>) => `${v.tipo === 'camion' ? 'Camión' : 'Furgoneta'} · ${v.matricula}`;
/** Vehicle a driver normally uses (first active one assigned to them). */
export const vehiculoHabitual = (vs: Vehiculo[], choferId: string) => vs.find((v) => v.activo && v.chofer_id === choferId);
