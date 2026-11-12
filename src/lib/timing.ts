export function secondsBetween(start: string | null, end: string | null, now = Date.now()) {
  if (!start) return 0;
  const seconds = ((end ? Date.parse(end) : now) - Date.parse(start)) / 1000;
  return Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
}
export function duration(seconds: number) {
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  return `${h ? `${h} h ` : ''}${m} min ${s} s`;
}
export function routeStage(r: { estado: string; hora_regreso: string | null }) {
  return r.estado === 'terminada' ? 'En lavandería · Finalizada' : r.hora_regreso ? 'De regreso a la lavandería' : r.estado === 'en_curso' ? 'En reparto' : r.estado === 'enviada' ? 'Lista para salir' : 'Borrador';
}
export function canReturn(stops: { completada: boolean }[]) {
  return stops.length > 0 && stops.every(p => p.completada);
}

export function stopStart(p: { completada: boolean; hora_inicio: string | null; hora_completada?: string | null }, r: { estado: string; hora_regreso: string | null } | undefined, now: string) {
  return !p.completada && !p.hora_inicio && !p.hora_completada && r?.estado === 'en_curso' && !r.hora_regreso ? now : null;
}
export function completionTime(p: { hora_completada: string | null }, now: string) {
  return p.hora_completada || now;
}
/** Today's date in Madrid as YYYY-MM-DD. */
export function hoyMadrid(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
/** Availability starts at 03:00 on the route date in Madrid, including DST. */
export function soloLectura(fecha: string, now = new Date()) {
  const today = hoyMadrid(now);
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', hourCycle: 'h23' }).format(now));
  return fecha > today || (fecha === today && hour < 3);
}
