import { expect, it } from 'vitest';
import { collectionPatch, moveStop, clientMapQuery } from '../lib/stop-workflow';
it('el chófer guarda recogida y nota sin alterar SC ni SS de la hoja', () => {
  const row = { recogida: true, entran_carros: 0.5, entran_sacas: 2, observaciones: 'Medio carro', salen_carros: 3, salen_sacas: 4 };
  expect(collectionPatch(row)).toEqual({ recogida: true, entran_carros: 0.5, entran_sacas: 2, observaciones: 'Medio carro' });
});
it('reordena clientes conservando identificadores', () => {
  expect(moveStop([{ id: 'a', orden: 0 }, { id: 'b', orden: 1 }], 'b', -1)).toEqual([{ id: 'b', orden: 0 }, { id: 'a', orden: 1 }]);
});
it('abre el mapa con la dirección real', () => {
  expect(clientMapQuery({ direccion: 'Calle Mayor 2, Altea', cliente_nombre: 'Hotel', zona: 'Altea' })).toBe('Calle Mayor 2, Altea');
});
