import { CheckCheck, Route, Truck } from 'lucide-react';
import type { Ruta } from '@/lib/cap';

/** Read-only presentation of existing route states. */
export function RouteOverview({ routes }: { routes: Ruta[] }) {
  return <div className="cap-overview" aria-label="Resumen de rutas">
    <div className="cap-stat"><div className="cap-stat-top"><strong>{routes.filter(r => r.estado === 'borrador' || r.estado === 'enviada').length}</strong><Route /></div><span>Pendientes</span></div>
    <div className="cap-stat"><div className="cap-stat-top"><strong>{routes.filter(r => r.estado === 'en_curso').length}</strong><Truck /></div><span>En curso</span></div>
    <div className="cap-stat"><div className="cap-stat-top"><strong>{routes.filter(r => r.estado === 'terminada').length}</strong><CheckCheck /></div><span>Terminadas</span></div>
  </div>;
}