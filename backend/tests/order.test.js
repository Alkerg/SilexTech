import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}` };

const pedidoFila = {
  id_pedido: '5',
  id_usuario: '21',
  fecha_pedido: '2026-12-01T15:00:00.000Z',
  estado: 'pendiente',
  total: '219.80',
  articulos: [
    {
      id_item: 9,
      id_pedido: 5,
      id_producto: 7,
      cantidad: 2,
      precio_unitario: 109.9,
      subtotal: 219.8,
      titulo: 'Mouse Gamer',
      imagen_url: 'https://img/mouse.png',
    },
  ],
};

/** Cliente de transacción falso: responde según el SQL y registra cada consulta. */
function clienteFalso({ productos, subtotal = 50 }) {
  const consultas = [];
  const client = {
    released: false,
    consultas,
    query: async (sql, params) => {
      consultas.push({ sql, params });
      if (/FOR UPDATE/.test(sql)) return { rows: productos };
      if (/INSERT INTO pedidos/.test(sql)) return { rows: [{ id_pedido: '5' }] };
      if (/SUM\(subtotal\)/.test(sql)) return { rows: [{ subtotal: String(subtotal) }] };
      if (/FROM pedidos pe/.test(sql)) return { rows: [pedidoFila] };
      return { rows: [], rowCount: 1 };
    },
    release: () => {
      client.released = true;
    },
  };
  return client;
}

describe('API /api/pedidos', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/pedidos`;
        resolve();
      });
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  describe('autenticación', () => {
    it('responde 401 sin token en todas las rutas', async () => {
      const queryMock = mock.method(db, 'query', async () => ({ rows: [] }));
      for (const [url, method] of [
        [baseUrl, 'GET'],
        [`${baseUrl}/5`, 'GET'],
        [baseUrl, 'POST'],
      ]) {
        const res = await fetch(url, { method });
        assert.equal(res.status, 401, `${method} ${url}`);
      }
      assert.equal(queryMock.mock.callCount(), 0);
    });
  });

  describe('GET /', () => {
    it('lista solo los pedidos del usuario autenticado con sus artículos', async () => {
      let sql = '';
      let params = [];
      mock.method(db, 'query', async (s, p) => {
        sql = s;
        params = p;
        return { rows: [pedidoFila] };
      });

      const res = await fetch(baseUrl, { headers: auth });
      assert.equal(res.status, 200);
      assert.match(sql, /WHERE pe\.id_usuario = \$1/);
      assert.match(sql, /ORDER BY pe\.fecha_pedido DESC/);
      assert.deepEqual(params, ['21']);
      const body = await res.json();
      assert.equal(body.length, 1);
      assert.equal(body[0].articulos[0].titulo, 'Mouse Gamer');
    });
  });

  describe('GET /:id', () => {
    it('filtra por pedido y por usuario', async () => {
      let params = [];
      mock.method(db, 'query', async (_s, p) => {
        params = p;
        return { rows: [pedidoFila] };
      });

      const res = await fetch(`${baseUrl}/5`, { headers: auth });
      assert.equal(res.status, 200);
      assert.deepEqual(params, ['5', '21']);
    });

    it('responde 404 si el pedido no existe o es de otro usuario', async () => {
      mock.method(db, 'query', async () => ({ rows: [] }));
      const res = await fetch(`${baseUrl}/99`, { headers: auth });
      assert.equal(res.status, 404);
      assert.equal((await res.json()).error, 'Pedido no encontrado');
    });

    it('responde 400 con un id inválido sin consultar la base de datos', async () => {
      const queryMock = mock.method(db, 'query', async () => ({ rows: [] }));
      const res = await fetch(`${baseUrl}/abc`, { headers: auth });
      assert.equal(res.status, 400);
      assert.equal(queryMock.mock.callCount(), 0);
    });
  });

  describe('POST /', () => {
    const post = (body) =>
      fetch(baseUrl, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

    for (const [caso, body] of [
      ['sin items', {}],
      ['items vacío', { items: [] }],
      ['id inválido', { items: [{ id_producto: 'x', cantidad: 1 }] }],
      ['cantidad 0', { items: [{ id_producto: 7, cantidad: 0 }] }],
      ['cantidad decimal', { items: [{ id_producto: 7, cantidad: 1.5 }] }],
      ['más de 99 unidades al sumar repetidos', { items: [{ id_producto: 7, cantidad: 60 }, { id_producto: 7, cantidad: 40 }] }],
    ]) {
      it(`responde 400 con ${caso} sin abrir transacción`, async () => {
        const connectMock = mock.method(db.pool, 'connect', async () => clienteFalso({ productos: [] }));
        const res = await post(body);
        assert.equal(res.status, 400);
        assert.equal(connectMock.mock.callCount(), 0);
      });
    }

    it('crea el pedido con precios de la base de datos, descuenta stock y confirma', async () => {
      const client = clienteFalso({ productos: [{ id: '7', titulo: 'Mouse Gamer', stock: 10 }] });
      mock.method(db.pool, 'connect', async () => client);

      // El precio enviado por el cliente se ignora.
      const res = await post({
        items: [
          { id_producto: 7, cantidad: 1, precio_unitario: 0.01 },
          { id_producto: '7', cantidad: 1 },
        ],
      });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.equal(body.id_pedido, '5');

      const sqls = client.consultas.map((c) => c.sql);
      assert.equal(sqls[0], 'BEGIN');
      assert.equal(sqls.at(-1), 'COMMIT');
      const insertItems = client.consultas.find((c) => /INSERT INTO pedido_item/.test(c.sql));
      assert.match(insertItems.sql, /p\.precio_oferta/);
      // Los repetidos se unen en una sola línea con la cantidad sumada.
      assert.deepEqual(insertItems.params, ['5', ['7'], [2]]);
      assert.ok(sqls.some((s) => /SET stock = p\.stock - x\.cantidad/.test(s)));
      const updateTotal = client.consultas.find((c) => /UPDATE pedidos SET total = \$1/.test(c.sql));
      assert.ok(updateTotal);
      assert.equal(updateTotal.params[0], 59.99); // subtotal 50 + envío 9.99
      assert.ok(sqls.some((s) => /DELETE FROM cart_items/.test(s)));
      assert.ok(client.released);
    });

    it('responde 404 y revierte si un producto no existe', async () => {
      const client = clienteFalso({ productos: [] });
      mock.method(db.pool, 'connect', async () => client);

      const res = await post({ items: [{ id_producto: 123, cantidad: 1 }] });
      assert.equal(res.status, 404);
      assert.deepEqual((await res.json()).productos, ['123']);
      assert.equal(client.consultas.at(-1).sql, 'ROLLBACK');
      assert.ok(!client.consultas.some((c) => /INSERT INTO pedidos/.test(c.sql)));
      assert.ok(client.released);
    });

    it('responde 409 y revierte si no hay stock suficiente', async () => {
      const client = clienteFalso({ productos: [{ id: '7', titulo: 'Mouse Gamer', stock: 1 }] });
      mock.method(db.pool, 'connect', async () => client);

      const res = await post({ items: [{ id_producto: 7, cantidad: 3 }] });
      assert.equal(res.status, 409);
      const body = await res.json();
      assert.deepEqual(body.productos, [{ id_producto: '7', titulo: 'Mouse Gamer', disponible: 1, solicitado: 3 }]);
      assert.equal(client.consultas.at(-1).sql, 'ROLLBACK');
      assert.ok(client.released);
    });
  });
});
