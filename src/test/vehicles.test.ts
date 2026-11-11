import { describe, it, expect } from 'vitest';
import { vehiculoHabitual, type Vehiculo } from '@/lib/cap';
const v = (id: string, chofer_id: string | null, activo = true) => ({ id, matricula: id, tipo: 'furgoneta', chofer_id, activo, created_at: '' }) as Vehiculo;
describe('vehiculoHabitual', () => {
  it('elige el vehículo activo asignado al chófer', () => {
    expect(vehiculoHabitual([v('A', 'x', false), v('B', 'y'), v('C', 'x')], 'x')?.matricula).toBe('C');
  });
});
