import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { consultarDisponibilidad, InventoryError, validarStock } from '../src/services/inventory.service.js';

describe('inventory.service.validarStock', () => {
  it('devuelve el stock disponible cuando alcanza para la cantidad solicitada', async () => {
    const client = { query: async () => ({ rows: [{ id: 7, stock: 5 }] }) };
    assert.equal(await validarStock(7, 5, client), 5);
  });

  it('lanza InventoryError 404 si el producto no existe', async () => {
    const client = { query: async () => ({ rows: [] }) };
    await assert.rejects(
      () => validarStock(999, 1, client),
      (err) => err instanceof InventoryError && err.status === 404
    );
  });

  it('lanza InventoryError 409 con stock_disponible cuando la cantidad supera el stock', async () => {
    const client = { query: async () => ({ rows: [{ id: 7, stock: 2 }] }) };
    await assert.rejects(
      () => validarStock(7, 3, client),
      (err) =>
        err instanceof InventoryError &&
        err.status === 409 &&
        err.detalles?.stock_disponible === 2
    );
  });
});

describe('inventory.service.consultarDisponibilidad', () => {
  it('devuelve disponible: true sin consultar BD si la lista está vacía', async () => {
    let llamadas = 0;
    const client = {
      query: async () => {
        llamadas += 1;
        return { rows: [] };
      },
    };
    const res = await consultarDisponibilidad([], client);
    assert.equal(llamadas, 0);
    assert.deepEqual(res, { disponible: true, items: [], faltantes: [], inexistentes: [] });
  });

  it('consulta varios productos en una sola query y reporta disponibles, faltantes e inexistentes', async () => {
    const consultas = [];
    const client = {
      query: async (sql, params) => {
        consultas.push({ sql, params });
        return {
          rows: [
            { id: '1', titulo: 'GPU', stock: 5 },
            { id: '2', titulo: 'CPU', stock: 1 },
          ],
        };
      },
    };

    const res = await consultarDisponibilidad(
      [
        { product_id: 1, quantity: 3 },
        { id_producto: 2, cantidad: 4 },
        { product_id: 99, quantity: 1 },
      ],
      client
    );

    assert.equal(consultas.length, 1);
    assert.deepEqual(consultas[0].params, [['1', '2', '99']]);
    assert.equal(res.disponible, false);
    assert.deepEqual(res.inexistentes, [99]);
    assert.deepEqual(res.faltantes, [{ product_id: 2, titulo: 'CPU', solicitado: 4, stock_disponible: 1 }]);
    assert.equal(res.items[0].disponible, true);
    assert.equal(res.items[1].disponible, false);
    assert.equal(res.items[2].disponible, false);
  });
});
