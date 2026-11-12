import { useState } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { CheckCircle2, PenLine } from 'lucide-react';
import { toast } from 'sonner';
import { CapShell } from '@/components/CapShell';
import { Button } from '@/components/ui/button';
import { SignaturePad } from '@/components/SignaturePad';
import { PayrollViewer } from '@/components/PayrollViewer';
import { metadata } from '@/lib/cap';
import { supabase } from '@/integrations/supabase/client';
import { documentos, mesTexto, tipoDoc } from '@/lib/nominas';
const q = queryOptions({ queryKey: ['mis-nominas'], queryFn: async () => { const { data } = await supabase.auth.getSession(); const id = data.session?.user.id; return (await documentos()).filter((d) => d.chofer_id === id); } });
export const Route = createFileRoute('/_authenticated/mis-nominas')({ head: () => metadata('Mis nóminas', 'Consulta y firma tus nóminas y horas del mes.'), loader: ({ context }) => context.queryClient.ensureQueryData(q), component: MisNominas });
function MisNominas() {
  const { data: docs, refetch } = useSuspenseQuery(q); const [firmando, setFirmando] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const firmar = async (id: string, firma: string) => { setBusy(true); const r = await supabase.from('documentos_nomina').update({ firma }).eq('id', id); setBusy(false); if (r.error) return toast.error('No se pudo firmar'); toast.success('Documento firmado'); setFirmando(null); void refetch(); return undefined; };
  return <CapShell title="Mis nóminas">{!docs.length ? <p className="text-muted-foreground">Aún no tienes nóminas ni horas.</p> : <div className="space-y-3">{docs.map((d) => <article key={d.id} className="rounded-lg border border-border bg-card p-4"><b className="block text-lg">{tipoDoc(d.tipo)}</b><span className="capitalize">{mesTexto(d.mes)}</span>
    <div className="mt-3 flex gap-2"><PayrollViewer document={d} onPosition={d.firmado_at ? async (position) => { const { data, error } = await supabase.from('documentos_nomina').update({ firma_posicion: { ...position } }).eq('id', d.id).select('id').single(); if (error || !data) throw error || new Error('No se guardó la ubicación'); await refetch(); } : undefined} />{!d.firmado_at && <Button className="flex-1" onClick={() => setFirmando(firmando === d.id ? null : d.id)}><PenLine />Firmar</Button>}</div>
    {d.firmado_at && <p className="mt-2 flex items-center gap-1 font-bold text-success"><CheckCircle2 className="h-4 w-4" />Firmado el {new Date(d.firmado_at).toLocaleString('es-ES')}</p>}
    {firmando === d.id && <div className="mt-3"><p className="mb-1 text-sm">Firma con el dedo en el recuadro:</p><SignaturePad busy={busy} onSign={(f) => void firmar(d.id, f)} /></div>}</article>)}</div>}</CapShell>;
}
