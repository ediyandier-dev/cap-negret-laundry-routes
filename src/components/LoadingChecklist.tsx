import { Checkbox } from '@/components/ui/checkbox';
import { fmtCantidad } from '@/lib/cantidad';
import { loadingSummary, pendingLoading } from '@/lib/loading';
import type { Parada } from '@/lib/cap';
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LoadingChecklist({ stops, disabled, onChange }: {
  stops: Parada[];
  disabled: boolean;
  onChange: (stop: Parada, patch: { carros_cargados?: boolean; sacas_cargadas?: boolean }) => void;
}) {
  const total = loadingSummary(stops);
  const [open, setOpen] = useState(true);
  const pending = pendingLoading(stops);
  if (!pending.length) return null;
  return <section className="mb-3 border-b border-border pb-2">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-lg font-bold">Carga del vehículo</h2>
      <Button variant="ghost" size="icon" aria-label={open ? 'Ocultar carga' : 'Mostrar carga'} aria-expanded={open} aria-controls="vehicle-loading-list" onClick={() => setOpen(!open)}>{open ? <ChevronUp /> : <ChevronDown />}</Button>
    </div>
    <p className="mb-2 text-sm font-bold text-primary">Cargados: {fmtCantidad(total.carrosCargados)}/{fmtCantidad(total.carros)} carros · {fmtCantidad(total.sacasCargadas)}/{fmtCantidad(total.sacas)} sacas</p>
    {open && <div id="vehicle-loading-list" className="max-h-64 overflow-y-auto overscroll-contain">
    <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] border-b border-border text-center text-xs font-bold text-muted-foreground"><span className="text-left">Cliente</span><span>Carros</span><span>Sacas</span></div>
    <div className="divide-y divide-border">{stops.filter(p => pending.includes(p)).map(p => <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] items-center">
      <h3 className="break-words py-2 pr-2 text-sm font-bold">{p.cliente_nombre}</h3>
      {([
        ['carros_cargados', p.salen_carros, 'carros'],
        ['sacas_cargadas', p.salen_sacas, 'sacas'],
      ] as const).map(([field, amount, label]) => amount > 0 ? <label key={field} className="flex min-h-11 cursor-pointer items-center justify-center gap-1.5 text-sm">
        <Checkbox className="h-6 w-6" checked={Boolean(p[field])} disabled={disabled} aria-label={`${p.cliente_nombre}: ${label} cargados`} onCheckedChange={checked => onChange(p, { [field]: checked === true })} />
        <span>{fmtCantidad(amount)}</span>
      </label> : <span key={field} className="text-center text-sm text-muted-foreground">—</span>)}
    </div>)}</div>
    {total.carros === 0 && total.sacas === 0 && <p className="text-sm text-muted-foreground">Sin carros ni sacas para cargar</p>}
    </div>}
  </section>;
}