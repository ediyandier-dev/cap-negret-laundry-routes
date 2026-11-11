import { describe, it, expect } from 'vitest';
import { ordenarPorEntrega } from '@/lib/delivery-order';
describe('ordenarPorEntrega', () => {
  it('pone los clientes en el orden en que se entregaron la última vez', () => {
    const rows = [{ cliente: 'A', orden: 1 }, { cliente: 'B', orden: 2 }, { cliente: 'C', orden: 3 }];
    const out = ordenarPorEntrega(rows, [{ nombre: 'C', orden_entrega: 1 }, { nombre: 'A', orden_entrega: 2 }, { nombre: 'B', orden_entrega: null }]);
    expect(out.map((r) => [r.cliente, r.orden])).toEqual([['C', 1], ['A', 2], ['B', 3]]);
  });
});
