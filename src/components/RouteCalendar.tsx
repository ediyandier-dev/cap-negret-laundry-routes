import { useEffect, useState } from 'react';
import { es } from 'date-fns/locale';
import { Calendar, CalendarDayButton } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { RouteAvailability, SteeringWheel } from '@/components/RouteAvailability';
import { hoyMadrid } from '@/lib/timing';
import type { Ruta } from '@/lib/cap';

export function useRouteClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    refresh();
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);
  return now;
}

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export function RouteCalendar({ routes, fecha, onSelect, now }: { routes: Ruta[]; fecha: string; onSelect: (fecha: string) => void; now: Date | null }) {
  if (!now) return <div className="mb-4 min-h-80" />;
  const today = hoyMadrid(now);
  const selected = fecha ? new Date(`${fecha}T12:00:00`) : undefined;
  const next = routes.filter(r => r.fecha >= today && r.estado !== 'terminada').sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  return <section aria-label="Calendario de rutas" className="cap-calendar">
    <div className="flex min-h-9 items-center justify-between"><h2 className="text-lg font-bold">Calendario de rutas</h2>{fecha && <Button variant="ghost" size="sm" onClick={() => onSelect('')}>Todas las fechas</Button>}</div>
    <Calendar mode="single" locale={es} selected={selected} defaultMonth={new Date(`${today}T12:00:00`)} onSelect={date => onSelect(date ? dateKey(date) : '')} className="mx-auto w-full max-w-sm px-0" classNames={{ month: 'flex w-full flex-col gap-2', day: 'relative h-9 w-full p-0 text-center', week: 'mt-1 flex w-full' }} components={{
      DayButton: props => {
        const key = dateKey(props.day.date);
        const scheduled = routes.filter(r => r.fecha === key && r.estado !== 'terminada');
        return <CalendarDayButton {...props} className="h-9 aspect-auto gap-0.5" aria-label={`${props.day.date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}, ${scheduled.length} rutas${scheduled.length ? key >= today ? ', próxima ruta' : '' : ''}`}>
          {props.day.date.getDate()}
          <span className="flex h-4 items-center gap-0.5">{scheduled.length > 0 && <><RouteAvailability fecha={key} now={now} /><span>{scheduled.length > 1 ? scheduled.length : ''}</span></>}</span>
        </CalendarDayButton>;
      },
    }} />
    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground"><span className="flex items-center gap-1"><SteeringWheel className="size-4 text-destructive" />No disponible</span><span className="flex items-center gap-1"><SteeringWheel className="size-4 text-success" />Disponible</span></div>
    {next && <div className="mt-4 flex items-center gap-3 border-l-2 border-success bg-success-soft px-3 py-2"><RouteAvailability fecha={next.fecha} now={now}/><p className="text-sm"><span className="block text-xs font-bold text-muted-foreground">Próxima ruta</span><b>{next.fecha.split('-').reverse().join('/')}</b> · {next.matricula || 'Sin matrícula'}</p></div>}
  </section>;
}