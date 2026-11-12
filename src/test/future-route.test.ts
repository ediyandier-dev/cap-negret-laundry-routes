import { describe, it, expect } from 'vitest';
import { soloLectura } from '@/lib/timing';
describe('ruta del día siguiente', () => {
  const now = new Date('2026-11-12T10:00:00Z');
  it('mañana es solo lectura', () => expect(soloLectura('2026-11-13', now)).toBe(true));
  it('hoy se puede editar', () => expect(soloLectura('2026-11-12', now)).toBe(false));
  it('no está disponible a las 02:59:59 de Madrid', () => expect(soloLectura('2026-11-12', new Date('2026-11-12T01:59:59Z'))).toBe(true));
  it('está disponible exactamente a las 03:00 de Madrid', () => expect(soloLectura('2026-11-12', new Date('2026-11-12T02:00:00Z'))).toBe(false));
  it('usa las 03:00 de Madrid también en verano', () => {
    expect(soloLectura('2026-07-12', new Date('2026-07-12T00:59:59Z'))).toBe(true);
    expect(soloLectura('2026-07-12', new Date('2026-07-12T01:00:00Z'))).toBe(false);
  });
  it('no habilita mañana aunque hoy ya sean más de las 03:00', () => expect(soloLectura('2026-11-13', new Date('2026-11-12T22:59:59Z'))).toBe(true));
});
