import { Checkbox } from '@/components/ui/checkbox';
import { fmtCantidad } from '@/lib/cantidad';
import { loadingSummary } from '@/lib/loading';
import type { Parada } from '@/lib/cap';

export function LoadingChecklist({ stops, disabled, onChange }: {
  stops: Parada[];
  disabled: boolean;
  onChange: (stop: Parada, patch: { carros_cargados?: boolean; sacas_cargadas?: boolean }) => void;
}) {
  const total = loadingSummary(stops);
  return <section className="mb-6 border-b border-border pb-4">
    <h2 className="mb-2 text-xl font-bold">Carga del vehículo</h2>
    <p className="mb-3 font-bold text-primary">Cargados: {fmtCantidad(total.carrosCargados)} / {fmtCantidad(total.carros)} carros · {fmtCantidad(total.sacasCargadas)} / {fmtCantidad(total.sacas)} sacas</p>
    <div className="space-y-2">{stops.filter(p => p.salen_carros > 0 || p.salen_sacas > 0).map(p => <div key={p.id} className="rounded-lg border border-border bg-card p-3">
      <h3 className="break-words font-bold">{p.cliente_nombre}</h3>
      <div className="mt-1 flex flex-wrap gap-x-4">{([
        ['carros_cargados', p.salen_carros, 'carros'],
        ['sacas_cargadas', p.salen_sacas, 'sacas'],
      ] as const).filter(([, amount]) => amount > 0).map(([field, amount, label]) => <label key={field} className="flex min-h-12 cursor-pointer items-center gap-3">
        <Checkbox className="h-6 w-6" checked={Boolean(p[field])} disabled={disabled} aria-label={`${p.cliente_nombre}: ${label} cargados`} onCheckedChange={checked => onChange(p, { [field]: checked === true })} />
        <span>{fmtCantidad(amount)} {label}</span>
      </label>)}</div>
    </div>)}</div>
    {total.carros === 0 && total.sacas === 0 && <p className="text-sm text-muted-foreground">Sin carros ni sacas para cargar</p>}
  </section>;
}