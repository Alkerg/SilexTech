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
});
