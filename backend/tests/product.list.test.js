import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');

describe('GET /api/productos', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/productos`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it('incluye LEFT JOIN marcas y expone marca_nombre junto a categoria_nombre', async () => {
    let executedSql = '';
    mock.method(db, 'query', async (sql) => {
      executedSql = sql;
      return {
        rows: [
          {
            id: 1,
            titulo: 'RTX 4090',
            precio: '19899.00',
            categoria_nombre: 'Tarjetas Gráficas',
            marca_nombre: 'NVIDIA',
          },
        ],
      };
    });

    const res = await fetch(baseUrl);
    assert.equal(res.status, 200);
    assert.match(executedSql, /LEFT JOIN marcas/i);
    const body = await res.json();
    assert.equal(body[0].marca_nombre, 'NVIDIA');
  });

  it('pagina resultados cuando se envía page y limit en /api/products', async () => {
    mock.restoreAll();
    const consultas = [];
    mock.method(db, 'query', async (sql, params) => {
      consultas.push({ sql, params });
      if (/COUNT\(\*\)/i.test(sql)) return { rows: [{ total: 5 }] };
      return {
        rows: [{ id: 3, titulo: 'Monitor', precio: '900.00', categoria_nombre: 'Monitores', marca_nombre: 'ASUS' }],
      };
    });

    const productsUrl = baseUrl.replace('/api/productos', '/api/products');
    const res = await fetch(`${productsUrl}?page=2&limit=2`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.total, 5);
    assert.equal(body.page, 2);
    assert.equal(body.limit, 2);
    assert.equal(body.totalPages, 3);
    assert.equal(body.items.length, 1);
    assert.deepEqual(consultas[1].params, [2, 2]);
  });

  it('responde 400 cuando page o limit son inválidos', async () => {
    mock.restoreAll();
    const query = mock.method(db, 'query');
    for (const qs of ['?page=0', '?page=abc', '?limit=0', '?limit=99']) {
      const res = await fetch(`${baseUrl}${qs}`);
      assert.equal(res.status, 400);
    }
    assert.equal(query.mock.callCount(), 0);
  });

  it('devuelve productos en oferta en /api/products/offers sin confundirlo con /:id', async () => {
    mock.restoreAll();
    let executedSql = '';
    mock.method(db, 'query', async (sql) => {
      executedSql = sql;
      return {
        rows: [
          { id: 3, titulo: 'Monitor', precio: '1105.00', en_oferta: true, precio_oferta: '900.00' },
        ],
      };
    });

    const productsUrl = baseUrl.replace('/api/productos', '/api/products');
    const res = await fetch(`${productsUrl}/offers`);
    assert.equal(res.status, 200);
    assert.match(executedSql, /p\.precio_oferta IS NOT NULL/i);
    const body = await res.json();
    assert.equal(body.length, 1);
    assert.equal(body[0].precio_oferta, '900.00');
  });
});
