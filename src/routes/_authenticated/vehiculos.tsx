import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { metadata, nombreVehiculo, usuarios, vehiculos } from '@/lib/cap';
const vq = queryOptions({ queryKey: ['vehiculos'], queryFn: vehiculos });
const uq = queryOptions({ queryKey: ['cuentas'], queryFn: usuarios });
type Edit = { id?: string; tipo: string; matricula: string; chofer_id: string };
export const Route = createFileRoute('/_authenticated/vehiculos')({ head: () => metadata('Vehículos', 'Furgonetas y camiones de cada chófer.'), loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(vq), context.queryClient.ensureQueryData(uq)]); }, component: VehiculosPage });
function VehiculosPage() {
  const { data: list, refetch } = useSuspenseQuery(vq); const { data: people } = useSuspenseQuery(uq);
  const [edit, setEdit] = useState<Edit | null>(null); const [busy, setBusy] = useState(false);
  const drivers = people.filter((u) => u.rol === 'chofer');
  const name = (id: string | null) => people.find((u) => u.id === id)?.nombre.trim() || 'Sin chófer habitual';
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!edit) return; setBusy(true);
    const row = { tipo: edit.tipo, matricula: edit.matricula.trim().toUpperCase(), chofer_id: edit.chofer_id || null };
    const res = edit.id ? await supabase.from('vehiculos').update(row).eq('id', edit.id) : await supabase.from('vehiculos').insert(row);
    setBusy(false);
    if (res.error) { toast.error(res.error.code === '23505' ? 'Esa matrícula ya existe' : res.error.message); return; }
    setEdit(null); await refetch(); toast.success('Vehículo guardado');
  }
  return <CapShell title="Vehículos"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Furgonetas y camiones</h2><Button size="xl" onClick={() => setEdit({ tipo: 'furgoneta', matricula: '', chofer_id: '' })}><Plus />Añadir vehículo</Button></div>
    {!list.length ? <div className="empty-state"><h2 className="text-xl font-bold">Aún no hay vehículos</h2></div> : <div className="space-y-2">{list.map((v) => <div key={v.id} className="flex items-center gap-2 rounded-lg border border-border bg-card p-3"><div className="min-w-0 flex-1"><b className="block">{nombreVehiculo(v)}</b><span className="text-sm text-muted-foreground">{name(v.chofer_id)}</span></div><Button variant="ghost" size="icon" aria-label={`Editar ${v.matricula}`} onClick={() => setEdit({ id: v.id, tipo: v.tipo, matricula: v.matricula, chofer_id: v.chofer_id ?? '' })}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Eliminar ${v.matricula}`} onClick={async () => { if (!confirm(`¿Eliminar ${v.matricula}?`)) return; const res = await supabase.from('vehiculos').delete().eq('id', v.id); if (res.error) toast.error(res.error.message); else { await refetch(); toast.success('Vehículo eliminado'); } }}><Trash2 /></Button></div>)}</div>}
    {edit && <div className="fixed inset-0 z-40 flex items-center justify-center bg-header/60 p-4"><form onSubmit={save} className="w-full max-w-md space-y-4 rounded-lg bg-card p-5"><div className="flex justify-between"><h2 className="text-xl font-bold">{edit.id ? 'Editar vehículo' : 'Añadir vehículo'}</h2><Button type="button" variant="ghost" size="icon" aria-label="Cerrar" onClick={() => setEdit(null)}><X /></Button></div>
      <label className="block font-bold">Tipo<select className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3" value={edit.tipo} onChange={(e) => setEdit({ ...edit, tipo: e.target.value })}><option value="furgoneta">Furgoneta</option><option value="camion">Camión</option></select></label>
      <label className="block font-bold">Matrícula<Input required value={edit.matricula} onChange={(e) => setEdit({ ...edit, matricula: e.target.value.toUpperCase() })} className="mt-1 h-12" /></label>
      <label className="block font-bold">Chófer habitual<select className="mt-1 h-12 w-full rounded-md border border-input bg-background px-3" value={edit.chofer_id} onChange={(e) => setEdit({ ...edit, chofer_id: e.target.value })}><option value="">Ninguno</option>{drivers.map((u) => <option key={u.id} value={u.id}>{u.nombre.trim() || 'Sin nombre'}</option>)}</select></label>
      <Button size="xl" type="submit" disabled={busy} className="w-full">{busy ? 'Guardando…' : 'Guardar vehículo'}</Button></form></div>}
  </CapShell>;
}
