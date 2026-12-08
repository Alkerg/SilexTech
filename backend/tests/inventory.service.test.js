import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { InventoryError, validarStock } from '../src/services/inventory.service.js';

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
