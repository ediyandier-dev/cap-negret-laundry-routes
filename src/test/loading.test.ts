import { describe, expect, it } from 'vitest';
import { loadingSummary } from '../lib/loading';

describe('Carga del vehículo', () => {
  it('cuenta carros y sacas por separado sin marcar entregas', () => {
    const stops = [
      { salen_carros: 2, salen_sacas: 3, carros_cargados: true, sacas_cargadas: false, completada: false },
      { salen_carros: 1, salen_sacas: 2, carros_cargados: false, sacas_cargadas: true, completada: false },
    ];
    expect(loadingSummary(stops)).toEqual({ carros: 3, sacas: 5, carrosCargados: 2, sacasCargadas: 2 });
    expect(stops.map(p => p.completada)).toEqual([false, false]);
  });
  it('conserva los cuartos y medios al sumar la carga', () => {
    expect(loadingSummary([{ salen_carros: 0.25, salen_sacas: 0.5, carros_cargados: true, sacas_cargadas: true }])).toEqual({ carros: 0.25, sacas: 0.5, carrosCargados: 0.25, sacasCargadas: 0.5 });
  });
});