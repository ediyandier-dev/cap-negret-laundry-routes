import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Truck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { nombreVehiculo, vehiculos } from '@/lib/cap';

export function VehiclePicker({ rutaId, matricula, disabled, onSaved }: { rutaId: string; matricula: string; disabled?: boolean; onSaved: () => void }) {
  const { data = [] } = useQuery({ queryKey: ['vehiculos'], queryFn: vehiculos });
  const options = data.filter((v) => v.activo);
  return <label className="mb-4 block rounded-lg border border-border bg-card p-3 font-bold"><span className="flex items-center gap-2"><Truck className="h-5 w-5" />Vehículo</span>
    <select aria-label="Vehículo" disabled={disabled} value={matricula} className="mt-2 h-12 w-full rounded-md border border-input bg-background px-3" onChange={async (e) => {
      if (!navigator.onLine) { toast.error('Conéctate para cambiar de vehículo'); return; }
      const res = await supabase.from('rutas').update({ matricula: e.target.value }).eq('id', rutaId);
      if (res.error) toast.error(res.error.message); else { toast.success('Vehículo cambiado'); onSaved(); }
    }}>
      {!options.some((v) => v.matricula === matricula) && <option value={matricula}>{matricula || 'Sin vehículo'}</option>}
      {options.map((v) => <option key={v.id} value={v.matricula}>{nombreVehiculo(v)}</option>)}
    </select></label>;
}
