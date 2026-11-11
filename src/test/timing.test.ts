import { describe, expect, it } from 'vitest';
import { canReturn, secondsBetween, routeStage } from '../lib/timing';
describe('Tiempos y regreso', () => {
  it('la ruta termina al llegar a lavandería, incluyendo el regreso', () => {
    expect(secondsBetween('2026-11-11T08:00:00Z', '2026-11-11T10:30:00Z')).toBe(9000);
    expect(routeStage({ estado: 'en_curso', hora_regreso: '2026-11-11T10:00:00Z' })).toBe('De regreso a la lavandería');
  });
  it('mide cada parada desde su inicio hasta completarla', () => {
    expect(secondsBetween('2026-11-11T08:10:00Z', '2026-11-11T08:25:00Z')).toBe(900);
  });
  it('solo permite regresar cuando todas las paradas están hechas', () => {
    expect(canReturn([{ completada: true }, { completada: false }])).toBe(false);
    expect(canReturn([{ completada: true }, { completada: true }])).toBe(true);
    expect(canReturn([])).toBe(false);
  });
  it('no inventa tiempos de paradas antiguas sin inicio', () => {
    expect(secondsBetween(null, '2026-11-11T08:25:00Z')).toBe(0);
  });
});