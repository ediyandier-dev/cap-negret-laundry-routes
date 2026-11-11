import { describe, expect, it } from 'vitest';
import { driverRoutes, isDriverSection, loginDestination } from '../lib/driver-access';
describe('Acceso del repartidor', () => {
  it('respeta el apartado chófer seleccionado al entrar', () => {
    expect(loginDestination('chofer')).toBe('/chofer');
    expect(loginDestination('admin')).toBe('/admin');
  });
  it('mantiene el apartado repartidor al abrir una ruta y una parada', () => {
    expect(isDriverSection('/chofer')).toBe(true);
    expect(isDriverSection('/ruta-chofer/123')).toBe(true);
    expect(isDriverSection('/parada/456')).toBe(true);
    expect(isDriverSection('/ruta-admin/123')).toBe(false);
  });
  it('muestra solo las rutas enviadas a la cuenta actual, incluso si es administrador', () => {
    const routes = [{ id: 1, chofer_id: 'yo', estado: 'enviada' }, { id: 2, chofer_id: 'otro', estado: 'enviada' }, { id: 3, chofer_id: 'yo', estado: 'borrador' }];
    expect(driverRoutes(routes, 'yo').map(r => r.id)).toEqual([1]);
  });
});