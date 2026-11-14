import { ReportDownload } from './ReportDownload';
import type { Ruta, Parada } from '@/lib/cap';
export function RouteReport({ ruta, stops, driver = '', actions = false }: { ruta: Ruta; stops: Parada[]; driver?: string; actions?: boolean }) {
  return <ReportDownload actions={actions} fecha={ruta.fecha}
    clientes={stops.map(p => ({ id: p.cliente_id, nombre: p.cliente_nombre, zona: p.zona, hora_apertura: p.hora_apertura, hora_recogida: p.hora_recogida, codigo_acceso: p.codigo_acceso, tiene_llaves: p.tiene_llaves, papel: p.papel, notas: p.notas_admin, orden: p.orden, activo: true }))}
    repartos={stops.map(p => ({ id: p.id, fecha: ruta.fecha, cliente_id: p.cliente_id, recogida: p.recogida, papel: p.papel, pago_contado: p.pago_contado, salen_carros: p.salen_carros, salen_sacas: p.salen_sacas, entran_carros: p.entran_carros, entran_sacas: p.entran_sacas, observaciones: p.observaciones, hecho: p.completada }))}
    jornada={{ fecha: ruta.fecha, hora_salida: ruta.hora_salida, hora_llegada: ruta.hora_llegada, matricula: ruta.matricula, chofer: driver }} />;
}
