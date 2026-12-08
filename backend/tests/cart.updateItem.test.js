import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

function clienteFalso({ item, filasFinales = [] }) {
  const consultas = [];
  const client = {
    released: false,
    consultas,
    query: async (sql, params) => {
      consultas.push({ sql, params });
      if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [] };
      if (/SELECT ci\.id/.test(sql)) {
        return { rows: item ? [{ id: item.id }] : [] };
      }
      if (/SELECT id, stock FROM productos/.test(sql)) {
        return { rows: item ? [{ id: params[0], stock: item.stock }] : [] };
      }
      if (/UPDATE cart_items/.test(sql)) {
        return { rows: [] };
      }
      if (/FROM carts c/.test(sql)) {
        return { rows: filasFinales };
      }
      throw new Error(`Consulta inesperada: ${sql}`);
    },
    release: () => {
      client.released = true;
    },
  };
  return client;
}

describe('PATCH /api/cart/items/:productId', () => {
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
    const res = await fetch(`${baseUrl}/api/cart/items/7`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: 2 }),
    });
    assert.equal(res.status, 401);
  });

  for (const [caso, path, body] of [
    ['productId inválido', '/api/cart/items/abc', { quantity: 2 }],
    ['quantity faltante', '/api/cart/items/7', {}],
    ['quantity 0', '/api/cart/items/7', { quantity: 0 }],
    ['quantity negativa', '/api/cart/items/7', { quantity: -1 }],
    ['quantity decimal', '/api/cart/items/7', { quantity: 2.5 }],
    ['quantity mayor a 99', '/api/cart/items/7', { quantity: 100 }],
  ]) {
    it(`responde 400 con ${caso} sin abrir transacción`, async () => {
      const connect = mock.method(db.pool, 'connect');
      const res = await fetch(`${baseUrl}${path}`, {
        method: 'PATCH',
        headers: auth,
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 400);
      assert.equal(connect.mock.callCount(), 0);
    });
  }

  it('responde 404 y revierte si el producto no está en el carrito', async () => {
    const client = clienteFalso({ item: null });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/items/7`, {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ quantity: 2 }),
    });
    assert.equal(res.status, 404);
    assert.equal(client.released, true);
    assert.ok(client.consultas.some((c) => c.sql === 'ROLLBACK'));
  });

  it('responde 409 y revierte si la nueva cantidad supera el stock', async () => {
    const client = clienteFalso({ item: { id: 10, stock: 3 } });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/items/7`, {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ quantity: 5 }),
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.equal(body.stock_disponible, 3);
    assert.equal(client.released, true);
    assert.ok(client.consultas.some((c) => c.sql === 'ROLLBACK'));
  });

  it('actualiza la cantidad y devuelve el carrito recalculado', async () => {
    const client = clienteFalso({
      item: { id: 10, stock: 10 },
      filasFinales: [
        {
          id: '10',
          product_id: '7',
          quantity: 4,
          titulo: 'Mouse Gamer',
          precio: '30.00',
          en_oferta: false,
          precio_oferta: null,
          stock: 10,
          precio_actual: '30.00',
          imagen_url: 'https://img/mouse.png',
        },
      ],
    });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/items/7`, {
      method: 'PATCH',
      headers: auth,
      body: JSON.stringify({ quantity: 4 }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.total_items, 4);
    assert.equal(body.subtotal, 120);
    assert.equal(body.envio, 0);
    assert.equal(body.total, 120);
    assert.equal(client.released, true);
    const update = client.consultas.find((c) => /UPDATE cart_items/.test(c.sql));
    assert.deepEqual(update.params, [4, 10]);
    assert.ok(client.consultas.some((c) => c.sql === 'COMMIT'));
  });
});
