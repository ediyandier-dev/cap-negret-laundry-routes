import { useEffect, useState } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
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
  const summary = [{ name: 'Ruta total', minutos: Number((total / 60).toFixed(2)) }, { name: 'Reparto', minutos: Number((secondsBetween(ruta.hora_salida, ruta.hora_regreso, now) / 60).toFixed(2)) }, { name: 'Regreso', minutos: Number((secondsBetween(ruta.hora_regreso, ruta.hora_llegada, now) / 60).toFixed(2)) }];
  const clock = (v: string | null) => v ? new Date(v).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) : '—';
  const timed = stops.filter(p => p.hora_inicio).map(p => ({ name: p.cliente_nombre, minutos: Number((secondsBetween(p.hora_inicio, p.hora_completada, now) / 60).toFixed(2)) }));
  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
  return <section className="my-5 border-y border-border py-4">
    <h2 className="text-lg font-bold">Tiempos de ruta</h2><p className="font-bold text-primary">{routeStage(ruta)}</p>
    <p className="my-2 text-2xl font-bold tabular-nums">{duration(total)}</p>
    <dl className="grid grid-cols-3 gap-2 text-sm"><div><dt>Salida</dt><dd className="font-bold">{clock(ruta.hora_salida)}</dd></div><div><dt>Regreso</dt><dd className="font-bold">{clock(ruta.hora_regreso)}</dd></div><div><dt>Llegada</dt><dd className="font-bold">{clock(ruta.hora_llegada)}</dd></div></dl>
    <p className="mt-3 text-sm font-bold">{stops.filter(p => p.completada).length} / {stops.length} paradas hechas</p>
    {ruta.hora_salida && <div className="mt-4 h-44 w-full" aria-label="Gráfica de tiempo total de ruta, paradas y regreso"><ResponsiveContainer width="100%" height="100%"><BarChart data={summary} layout="vertical" margin={{ left: 0, right: 24 }}><XAxis type="number" unit=" min" tick={{ fontSize: 16, fill: 'var(--muted-foreground)' }} /><YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 16, fill: 'var(--foreground)' }} /><Tooltip formatter={(v: number) => [`${v} min`, 'Tiempo']} /><Bar dataKey="minutos" fill="var(--primary)" barSize={22} /></BarChart></ResponsiveContainer></div>}
    {timed.length > 0 && <><h3 className="mt-4 font-bold">Tiempo por parada</h3><div className="max-h-80 overflow-y-auto"><div className="w-full" style={{ height: Math.max(150, timed.length * 48) }} aria-label="Gráfica de tiempo por parada"><ResponsiveContainer width="100%" height="100%"><BarChart data={timed} layout="vertical" margin={{ right: 28 }}><XAxis type="number" unit=" min" tick={{ fontSize: 16, fill: 'var(--muted-foreground)' }}/><YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 16, fill: 'var(--foreground)' }}/><Tooltip formatter={(v: number) => [`${v} min`, 'Tiempo']}/><Bar dataKey="minutos" barSize={22}>{timed.map((p,i) => <Cell key={p.name + i} fill={colors[i % colors.length]}/>)}</Bar></BarChart></ResponsiveContainer></div></div></>}
  </section>;
}