import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  consultarDisponibilidad,
  descontarStock,
  InventoryError,
  reponerStock,
  validarStock,
} from '../src/services/inventory.service.js';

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

describe('inventory.service.descontarStock', () => {
  it('descuenta unidades con UPDATE ... WHERE stock >= cantidad en orden de id', async () => {
    const consultas = [];
    const client = {
      query: async (sql, params) => {
        consultas.push({ sql, params });
        return { rows: [{ id: params[0], titulo: `Prod ${params[0]}`, stock: 5 - params[1] }] };
      },
    };

    const res = await descontarStock(
      [
        { product_id: 9, quantity: 2 },
        { product_id: 3, quantity: 1 },
        { id_producto: 3, cantidad: 2 },
      ],
      client
    );

    assert.equal(consultas.length, 2);
    assert.match(consultas[0].sql, /UPDATE productos/i);
    assert.match(consultas[0].sql, /WHERE id = \$1 AND stock >= \$2/i);
    assert.deepEqual(consultas[0].params, ['3', 3]);
    assert.deepEqual(consultas[1].params, ['9', 2]);
    assert.deepEqual(res, [
      { id: 3, titulo: 'Prod 3', stock: 2 },
      { id: 9, titulo: 'Prod 9', stock: 3 },
    ]);
  });

  it('lanza InventoryError 409 si UPDATE no afecta filas y el producto existe sin stock suficiente', async () => {
    const client = {
      query: async (sql) => {
        if (/UPDATE productos/i.test(sql)) return { rows: [] };
        return { rows: [{ id: '7', titulo: 'Mouse', stock: 1 }] };
      },
    };

    await assert.rejects(
      () => descontarStock([{ product_id: 7, quantity: 3 }], client),
      (err) =>
        err instanceof InventoryError &&
        err.status === 409 &&
        err.detalles?.disponible === 1 &&
        err.detalles?.solicitado === 3
    );
  });

  it('lanza InventoryError 404 si el producto no existe', async () => {
    const client = { query: async () => ({ rows: [] }) };
    await assert.rejects(
      () => descontarStock([{ product_id: 999, quantity: 1 }], client),
      (err) => err instanceof InventoryError && err.status === 404
    );
  });
});

describe('inventory.service.reponerStock', () => {
  it('suma unidades al stock del producto y devuelve el nuevo total', async () => {
    const client = {
      query: async (sql, params) => {
        assert.match(sql, /SET stock = stock \+ \$2/i);
        assert.deepEqual(params, [3, 5]);
        return { rows: [{ id: '3', titulo: 'Monitor', stock: 9 }] };
      },
    };
    assert.deepEqual(await reponerStock(3, 5, client), { id: 3, titulo: 'Monitor', stock: 9 });
  });

  it('rechaza con 400 parámetros inválidos y con 404 si el producto no existe', async () => {
    const client = { query: async () => ({ rows: [] }) };
    await assert.rejects(
      () => reponerStock('abc', 5, client),
      (err) => err instanceof InventoryError && err.status === 400
    );
    await assert.rejects(
      () => reponerStock(3, 0, client),
      (err) => err instanceof InventoryError && err.status === 400
    );
    await assert.rejects(
      () => reponerStock(999, 5, client),
      (err) => err instanceof InventoryError && err.status === 404
    );
  });
});
