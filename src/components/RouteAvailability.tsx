import { soloLectura } from '@/lib/timing';

/** A steering wheel, rather than a ship's wheel. */
export function SteeringWheel({ className = '' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={className}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="2" /><path d="M3 10h7m4 0h7m-9 4v7" /></svg>;
}

export function RouteAvailability({ fecha, now }: { fecha: string; now: Date }) {
  const locked = soloLectura(fecha, now);
  const label = locked ? 'No disponible · desde las 03:00 del día de la ruta' : 'Disponible';
  return <span role="img" aria-label={label} title={label} className={locked ? 'shrink-0 text-destructive' : 'shrink-0 text-success'}><SteeringWheel className="size-6" /></span>;
}