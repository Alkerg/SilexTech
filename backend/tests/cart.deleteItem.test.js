import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { shippingConfig } = await import('../src/config/env.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}` };

describe('DELETE /api/cart/items/:productId', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('responde 401 sin token', async () => {
    const res = await fetch(`${baseUrl}/api/cart/items/7`, { method: 'DELETE' });
    assert.equal(res.status, 401);
  });

  it('responde 400 con productId inválido sin consultar la base de datos', async () => {
    const query = mock.method(db, 'query');
    const res = await fetch(`${baseUrl}/api/cart/items/abc`, { method: 'DELETE', headers: auth });
    assert.equal(res.status, 400);
    assert.equal(query.mock.callCount(), 0);
  });

  it('responde 404 si el producto no está en el carrito del usuario', async () => {
    mock.method(db, 'query', async (_sql, params) => {
      assert.deepEqual(params, ['21', '7']);
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/cart/items/7`, { method: 'DELETE', headers: auth });
    assert.equal(res.status, 404);
  });

  it('elimina el ítem y devuelve el carrito actualizado', async () => {
    let llamada = 0;
    mock.method(db, 'query', async (sql, params) => {
      llamada += 1;
      if (llamada === 1) {
        assert.match(sql, /DELETE FROM cart_items/);
        assert.deepEqual(params, ['21', '7']);
        return { rows: [{ id: 10 }] };
      }
      assert.deepEqual(params, ['21']);
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/cart/items/7`, { method: 'DELETE', headers: auth });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      items: [],
      total_items: 0,
      subtotal: 0,
      envio: 0,
      envio_gratis_desde: shippingConfig.freeFrom,
      total: 0,
    });
  });

  it('DELETE /api/cart vacía todos los ítems del carrito del usuario', async () => {
    let llamada = 0;
    mock.method(db, 'query', async (sql, params) => {
      llamada += 1;
      if (llamada === 1) {
        assert.match(sql, /DELETE FROM cart_items/);
        assert.deepEqual(params, ['21']);
        return { rows: [] };
      }
      assert.deepEqual(params, ['21']);
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/cart`, { method: 'DELETE', headers: auth });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.items, []);
    assert.equal(body.total, 0);
  });
});
