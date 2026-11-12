import { useEffect, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { crearInforme } from '@/lib/informe';
import { deliverFile } from '@/lib/file-delivery';
import { ReportPreview } from '@/components/ReportPreview';
import type { Cliente, Jornada, Reparto } from '@/lib/data';

export function ReportDownload({ fecha, clientes, repartos, jornada }: {
  fecha: string; clientes: Cliente[]; repartos: Reparto[]; jornada: Jornada;
}) {
  const [prepared, setPrepared] = useState<{ blob: Blob; filename: string } | null>(null);
  const [error, setError] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setPrepared(null); setError(false);
    try {
      setPrepared({ blob: crearInforme(fecha, clientes, repartos, jornada), filename: `reparto-${fecha}.pdf` });
    } catch {
      setError(true);
    }
  }, [fecha, clientes, repartos, jornada]);

  const download = () => {
    if (!prepared) return;
    setOpen(true);
    setSharing(true);
    // No generation or await before delivery: mobile sharing needs this click.
    void deliverFile(prepared.blob, prepared.filename)
      .catch(() => toast.error('No se pudo guardar el informe. Inténtalo desde Chrome o Safari.'))
      .finally(() => setSharing(false));
  };
  return <div className="mb-5">
    <Button variant="outline" className="w-full" disabled={!prepared || sharing} onClick={download}>
      {!prepared && !error ? <LoaderCircle className="animate-spin" /> : <Download />}
      {!prepared && !error ? 'Preparando PDF…' : 'Descargar informe PDF'}
    </Button>
    {error && <p role="alert" className="mt-2 text-sm text-destructive">No se pudo preparar el informe. Vuelve a abrir la ruta e inténtalo de nuevo.</p>}
    {prepared && <ReportPreview file={prepared} open={open} onOpenChange={setOpen} />}
  </div>;
}