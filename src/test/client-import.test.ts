import { describe, expect, it } from 'vitest';
import { parseClientCsv, readImportedClients, onlyNewClients } from '../lib/client-import';
describe('Importar clientes', () => {
  it('lee clientes de CSV conservando códigos y permisos de acceso', () => {
    expect(parseClientCsv('nombre,zona,codigo_acceso,tiene_llaves,papel\nHotel documento,Altea,0012,SI,NO')[0]).toMatchObject({ nombre: 'Hotel documento', zona: 'Altea', codigo_acceso: '0012', tiene_llaves: true, papel: false, activo: true });
  });
  it('rechaza documentos sin clientes legibles', () => { expect(() => readImportedClients('{"clientes":[]}')).toThrow(); });
  it('rechaza horarios inválidos antes de guardar', () => { expect(() => parseClientCsv('nombre,hora_apertura\nCliente,29:85')).toThrow(); });
  it('omite clientes registrados aunque cambien mayúsculas y espacios y conserva solo nuevos', () => {
    expect(onlyNewClients([{ nombre: '  HOTEL   ALTEA ' }, { nombre: 'Cliente nuevo' }], [{ nombre: 'Hotel Altea' }])).toEqual([{ nombre: 'Cliente nuevo' }]);
  });
  it('omite repeticiones de un cliente nuevo dentro de la misma foto', () => {
    expect(onlyNewClients([{ nombre: 'Nuevo cliente' }, { nombre: ' NUEVO  CLIENTE ' }], [])).toEqual([{ nombre: 'Nuevo cliente' }]);
  });
  it('no añade nada si todos están registrados, incluso clientes inactivos', () => {
    const registered = [{ nombre: 'Cliente existente', activo: false }];
    expect(onlyNewClients([{ nombre: 'Cliente existente' }], registered)).toEqual([]);
  });
  it('vuelve a omitir un cliente renombrado como registrado al guardar', () => {
    const registered = [{ nombre: 'Cliente existente' }];
    const preview = onlyNewClients([{ nombre: 'Cliente nuevo' }], registered);
    expect(onlyNewClients(preview.map((r) => ({ ...r, nombre: 'Cliente existente' })), registered)).toEqual([]);
  });
});