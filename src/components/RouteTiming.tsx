import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { Ruta, Parada } from '@/lib/cap';
import { duration, secondsBetween, routeStage } from '@/lib/timing';
export function useClock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return now;
}
export function RouteTiming({ ruta, stops }: { ruta: Ruta; stops: Parada[] }) {
  const now = useClock();
  const total = secondsBetween(ruta.hora_salida, ruta.hora_llegada, now);
  const service = stops.reduce((sum, p) => sum + secondsBetween(p.hora_inicio, p.hora_completada, now), 0);
  const chart = stops.filter(p => p.hora_inicio).map(p => ({ name: p.cliente_nombre, minutos: Number((secondsBetween(p.hora_inicio, p.hora_completada, now) / 60).toFixed(2)) }));
  const summary = [{ name: 'Ruta total', minutos: Number((total / 60).toFixed(2)) }, { name: 'En paradas', minutos: Number((service / 60).toFixed(2)) }, { name: 'Regreso', minutos: Number((secondsBetween(ruta.hora_regreso, ruta.hora_llegada, now) / 60).toFixed(2)) }];
  const clock = (v: string | null) => v ? new Date(v).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '—';
  return <section className="my-5 border-y border-border py-4">
    <h2 className="text-lg font-bold">Tiempos de ruta</h2><p className="font-bold text-primary">{routeStage(ruta)}</p>
    <p className="my-2 text-2xl font-bold tabular-nums">{duration(total)}</p>
    <dl className="grid grid-cols-3 gap-2 text-sm"><div><dt>Salida</dt><dd className="font-bold">{clock(ruta.hora_salida)}</dd></div><div><dt>Regreso</dt><dd className="font-bold">{clock(ruta.hora_regreso)}</dd></div><div><dt>Llegada</dt><dd className="font-bold">{clock(ruta.hora_llegada)}</dd></div></dl>
    <p className="mt-3 text-sm font-bold">{stops.filter(p => p.completada).length} / {stops.length} paradas hechas</p>
    {ruta.hora_salida && <div className="mt-4 h-44 w-full" aria-label="Gráfica de tiempo total de ruta, paradas y regreso"><ResponsiveContainer width="100%" height="100%"><BarChart data={summary} layout="vertical" margin={{ left: 0, right: 24 }}><XAxis type="number" unit=" min" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 11, fill: 'var(--foreground)' }} /><Tooltip formatter={(v: number) => [`${v} min`, 'Tiempo']} /><Bar dataKey="minutos" fill="var(--primary)" barSize={22} /></BarChart></ResponsiveContainer></div>}
    <h3 className="mt-4 font-bold">Tiempo por parada</h3>
    {chart.length > 0 && <div className="mt-2 h-56 w-full" aria-label="Gráfica de minutos por parada"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><XAxis dataKey="name" tick={false} /><YAxis unit=" min" width={55} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} /><Tooltip formatter={(v: number) => [`${v} min`, 'Tiempo']} /><Bar dataKey="minutos" fill="var(--chart-2)" /></BarChart></ResponsiveContainer></div>}
    <ul className="mt-2 divide-y divide-border">{stops.map(p => <li key={p.id} className="flex items-start justify-between gap-3 py-2 text-sm"><span className="min-w-0 break-words">{p.cliente_nombre}</span><span className="shrink-0 font-bold tabular-nums">{p.hora_inicio ? duration(secondsBetween(p.hora_inicio, p.hora_completada, now)) : p.completada ? 'Sin tiempo registrado' : 'Pendiente'}</span></li>)}</ul>
  </section>;
}