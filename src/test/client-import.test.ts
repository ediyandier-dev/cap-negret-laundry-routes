import { describe, expect, it } from 'vitest';
import { parseClientCsv, readImportedClients } from '../lib/client-import';
describe('Importar clientes', () => {
  it('lee clientes de CSV conservando códigos y permisos de acceso', () => {
    expect(parseClientCsv('nombre,zona,codigo_acceso,tiene_llaves,papel\nHotel documento,Altea,0012,SI,NO')[0]).toMatchObject({ nombre: 'Hotel documento', zona: 'Altea', codigo_acceso: '0012', tiene_llaves: true, papel: false, activo: true });
  });
  it('rechaza documentos sin clientes legibles', () => { expect(() => readImportedClients('{"clientes":[]}')).toThrow(); });
  it('rechaza horarios inválidos antes de guardar', () => { expect(() => parseClientCsv('nombre,hora_apertura\nCliente,29:85')).toThrow(); });
});