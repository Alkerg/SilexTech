import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

function clienteFalso({ producto, cantidadExistente = null, filasFinales = [] }) {
  const consultas = [];
  const client = {
    released: false,
    consultas,
    query: async (sql, params) => {
      consultas.push({ sql, params });
      if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [] };
      if (/SELECT id, stock FROM productos/.test(sql)) {
        return { rows: producto ? [producto] : [] };
      }
      if (/INSERT INTO carts/.test(sql)) {
        return { rows: [{ id: 3 }] };
      }
      if (/SELECT quantity FROM cart_items/.test(sql)) {
        return { rows: cantidadExistente === null ? [] : [{ quantity: cantidadExistente }] };
      }
      if (/INSERT INTO cart_items/.test(sql)) {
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

describe('POST /api/cart/items', () => {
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
    const res = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: 7, quantity: 1 }),
    });
    assert.equal(res.status, 401);
  });

  for (const [caso, body] of [
    ['product_id faltante', { quantity: 1 }],
    ['product_id inválido', { product_id: 'abc', quantity: 1 }],
    ['quantity 0', { product_id: 7, quantity: 0 }],
    ['quantity decimal', { product_id: 7, quantity: 1.5 }],
    ['quantity mayor a 99', { product_id: 7, quantity: 100 }],
  ]) {
    it(`responde 400 con ${caso} sin abrir transacción`, async () => {
      const connect = mock.method(db.pool, 'connect');
      const res = await fetch(`${baseUrl}/api/cart/items`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 400);
      assert.equal(connect.mock.callCount(), 0);
    });
  }

  it('responde 404 y revierte si el producto no existe', async () => {
    const client = clienteFalso({ producto: null });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ product_id: 999, quantity: 1 }),
    });
    assert.equal(res.status, 404);
    assert.equal(client.released, true);
    assert.ok(client.consultas.some((c) => c.sql === 'ROLLBACK'));
  });

  it('responde 409 si la cantidad sumada supera el stock disponible', async () => {
    const client = clienteFalso({ producto: { id: 7, stock: 5 }, cantidadExistente: 4 });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ product_id: 7, quantity: 2 }),
    });
    assert.equal(res.status, 409);
    const body = await res.json();
    assert.equal(body.stock_disponible, 5);
    assert.equal(client.released, true);
    assert.ok(client.consultas.some((c) => c.sql === 'ROLLBACK'));
  });

  it('agrega un producto nuevo (quantity por defecto 1) y suma si ya existe usando ON CONFLICT', async () => {
    const client = clienteFalso({
      producto: { id: 7, stock: 10 },
      cantidadExistente: 2,
      filasFinales: [
        {
          id: '10',
          product_id: '7',
          quantity: 3,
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

    const res = await fetch(`${baseUrl}/api/cart/items`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ product_id: 7 }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();

    assert.equal(body.total_items, 3);
    assert.equal(body.subtotal, 90);
    assert.equal(client.released, true);
    const upsert = client.consultas.find((c) => /INSERT INTO cart_items/.test(c.sql));
    assert.ok(upsert);
    assert.match(upsert.sql, /ON CONFLICT \(cart_id, product_id\)/);
    assert.match(upsert.sql, /quantity = cart_items\.quantity \+ EXCLUDED\.quantity/);
    assert.deepEqual(upsert.params, [3, '7', 1]);
    assert.ok(client.consultas.some((c) => c.sql === 'COMMIT'));
  });
});
