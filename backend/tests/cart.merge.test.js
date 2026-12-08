import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

function clienteFalso({ productos = [], existentes = [], filasFinales = [] }) {
  const consultas = [];
  const client = {
    released: false,
    consultas,
    query: async (sql, params) => {
      consultas.push({ sql, params });
      if (/^(BEGIN|COMMIT|ROLLBACK)$/.test(sql)) return { rows: [] };
      if (/INSERT INTO carts/.test(sql)) return { rows: [{ id: 3 }] };
      if (/SELECT id, stock FROM productos/.test(sql)) return { rows: productos };
      if (/SELECT product_id, quantity FROM cart_items/.test(sql)) return { rows: existentes };
      if (/INSERT INTO cart_items/.test(sql)) return { rows: [] };
      if (/FROM carts c/.test(sql)) return { rows: filasFinales };
      throw new Error(`Consulta inesperada: ${sql}`);
    },
    release: () => {
      client.released = true;
    },
  };
  return client;
}

describe('POST /api/cart/merge', () => {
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
    const res = await fetch(`${baseUrl}/api/cart/merge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ product_id: 7, quantity: 1 }] }),
    });
    assert.equal(res.status, 401);
  });

  for (const [caso, body] of [
    ['sin items', {}],
    ['items no es arreglo', { items: 'abc' }],
    ['product_id inválido', { items: [{ product_id: 'abc', quantity: 1 }] }],
    ['quantity 0', { items: [{ product_id: 7, quantity: 0 }] }],
    ['quantity mayor a 99', { items: [{ product_id: 7, quantity: 100 }] }],
  ]) {
    it(`responde 400 con ${caso} sin abrir transacción`, async () => {
      const connect = mock.method(db.pool, 'connect');
      const res = await fetch(`${baseUrl}/api/cart/merge`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 400);
      assert.equal(connect.mock.callCount(), 0);
    });
  }

  it('con items vacío devuelve el carrito actual sin abrir transacción', async () => {
    const connect = mock.method(db.pool, 'connect');
    mock.method(db, 'query', async () => ({ rows: [] }));

    const res = await fetch(`${baseUrl}/api/cart/merge`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({ items: [] }),
    });
    assert.equal(res.status, 200);
    assert.equal(connect.mock.callCount(), 0);
  });

  it('fusiona ítems sumando existentes, limita al stock disponible e ignora sin stock o inexistentes', async () => {
    const client = clienteFalso({
      productos: [
        { id: 7, stock: 5 },
        { id: 8, stock: 10 },
        { id: 9, stock: 0 },
      ],
      existentes: [{ product_id: 7, quantity: 4 }],
      filasFinales: [
        {
          id: '10',
          product_id: '7',
          quantity: 5,
          titulo: 'Mouse',
          precio: '50.00',
          en_oferta: false,
          precio_oferta: null,
          stock: 5,
          precio_actual: '50.00',
          imagen_url: null,
        },
        {
          id: '11',
          product_id: '8',
          quantity: 2,
          titulo: 'Teclado',
          precio: '80.00',
          en_oferta: false,
          precio_oferta: null,
          stock: 10,
          precio_actual: '80.00',
          imagen_url: null,
        },
      ],
    });
    mock.method(db.pool, 'connect', async () => client);

    const res = await fetch(`${baseUrl}/api/cart/merge`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        items: [
          { product_id: 7, quantity: 3 }, // 4 existente + 3 = 7 -> tope stock 5
          { product_id: 8, quantity: 2 }, // nuevo -> 2
          { product_id: 9, quantity: 1 }, // stock 0 -> ignorado
          { product_id: 999, quantity: 1 }, // inexistente -> ignorado
        ],
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.total_items, 7);
    assert.equal(body.subtotal, 410);
    assert.equal(body.ajustes.length, 3);
    assert.deepEqual(
      body.ajustes.map((a) => [a.product_id, a.motivo, a.aplicado]),
      [
        [7, 'ajustado_stock', 5],
        [9, 'sin_stock', 0],
        [999, 'sin_stock', 0],
      ]
    );
    assert.equal(client.released, true);

    const upsert = client.consultas.find((c) => /INSERT INTO cart_items/.test(c.sql));
    assert.deepEqual(upsert.params, [3, ['7', '8'], [5, 2]]);
    assert.ok(client.consultas.some((c) => c.sql === 'COMMIT'));
  });
});
