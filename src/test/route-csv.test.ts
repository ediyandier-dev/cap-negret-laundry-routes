import { describe, expect, it } from 'vitest';
import { parseRutaCsv, normalizarCliente } from '@/lib/route-csv';
describe('Importar ruta CSV', () => {
  const header = 'orden,zona,cliente,hora_apertura,hora_reparto,papel,pago_contado,llaves,codigo_acceso,recogida,salen_carros,salen_sacas,notas\n';
  it('convierte SI/NO y conserva carros, sacas y horarios', () => {
    const [row] = parseRutaCsv(header+'2,Altea,Cliente prueba,08:00,12:00,SI,NO,SI,1234,NO,3,4,Nota');
    expect(row).toMatchObject({ orden:2,papel:true,pago_contado:false,llaves:true,recogida:false,salen_carros:3,salen_sacas:4,hora_reparto:'12:00',notas:'Nota' });
  });
  it('reutiliza el nombre normalizado sin distinguir espacios o mayúsculas', () => { expect(normalizarCliente('  HOTEL   ALTEA ')).toBe(normalizarCliente('hotel altea')); });
  it('rechaza cantidades negativas', () => { expect(()=>parseRutaCsv(header+'1,Altea,Cliente,08:00,12:00,NO,NO,NO,,NO,-1,0,')).toThrow('salen_carros'); });
});