import { describe, it, expect } from 'vitest';
import { soloLectura } from '@/lib/timing';
describe('ruta del día siguiente', () => {
  const now = new Date('2026-11-12T10:00:00Z');
  it('mañana es solo lectura', () => expect(soloLectura('2026-11-13', now)).toBe(true));
  it('hoy se puede editar', () => expect(soloLectura('2026-11-12', now)).toBe(false));
});
