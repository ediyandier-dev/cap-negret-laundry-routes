import { describe, it, expect } from 'vitest';
import { fmtCantidad, parseCantidad } from '@/lib/cantidad';
describe('cantidades con cuartos', () => {
  it('lee ¼ y ½', () => { expect(parseCantidad('1/4')).toBe(0.25); expect(parseCantidad('1 1/2')).toBe(1.5); expect(parseCantidad('0,5')).toBe(0.5); expect(parseCantidad('½')).toBe(0.5); });
  it('rechaza valores que no son cuartos', () => { expect(parseCantidad('0.3')).toBeNull(); expect(parseCantidad('-1')).toBeNull(); });
  it('muestra fracciones', () => { expect(fmtCantidad(0.25)).toBe('¼'); expect(fmtCantidad(2.5)).toBe('2½'); expect(fmtCantidad(3)).toBe('3'); });
});
