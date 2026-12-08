import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');

describe('GET /api/banners', () => {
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

  it('devuelve los banners activos ordenados por orden', async () => {
    const filas = [
      { id: 1, imagen: 'https://img/b1.jpg', titulo: 'Promo 1', enlace: '/search?q=rtx', orden: 1, activo: true },
      { id: 2, imagen: 'https://img/b2.jpg', titulo: 'Promo 2', enlace: '/search?q=oled', orden: 2, activo: true },
    ];
    mock.method(db, 'query', async (sql) => {
      assert.match(sql, /FROM banners/i);
      assert.match(sql, /WHERE activo = TRUE/i);
      assert.match(sql, /ORDER BY orden ASC/i);
      return { rows: filas };
    });

    const res = await fetch(`${baseUrl}/api/banners`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), filas);
  });
});
