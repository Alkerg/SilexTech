import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');

describe('GET /api/brands y /api/marcas', () => {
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

  for (const path of ['/api/brands', '/api/marcas']) {
    it(`devuelve las marcas ordenadas en ${path}`, async () => {
      const filas = [
        { id_marca: 3, nombre: 'AMD' },
        { id_marca: 2, nombre: 'ASUS' },
      ];
      mock.method(db, 'query', async (sql) => {
        assert.match(sql, /FROM marcas/i);
        return { rows: filas };
      });

      const res = await fetch(`${baseUrl}${path}`);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), filas);
    });
  }
});
