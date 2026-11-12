import { describe, expect, it } from 'vitest';
import { canReturn, secondsBetween, routeStage, stopStart, completionTime } from '../lib/timing';
describe('Tiempos y regreso', () => {
  it('empieza automáticamente al abrir una parada activa sin reiniciar las ya iniciadas', () => {
    const now='2026-11-12T10:00:00Z';
    const r={estado:'en_curso',hora_regreso:null};
    expect(stopStart({completada:false,hora_inicio:null},r,now)).toBe(now);
    expect(stopStart({completada:false,hora_inicio:now},r,now)).toBeNull();
    expect(stopStart({completada:true,hora_inicio:null},r,now)).toBeNull();
    expect(stopStart({completada:false,hora_inicio:null},{estado:'terminada',hora_regreso:now},now)).toBeNull();
  });
  it('conserva el tiempo original al corregir una entrega', () => {
    expect(completionTime({hora_completada:'2026-11-12T10:05:00Z'},'2026-11-12T11:00:00Z')).toBe('2026-11-12T10:05:00Z');
    expect(completionTime({hora_completada:null},'2026-11-12T11:00:00Z')).toBe('2026-11-12T11:00:00Z');
  });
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