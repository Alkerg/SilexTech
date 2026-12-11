import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');

describe('GET /api/productos/:id', () => {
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

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('devuelve el producto con categoria_nombre y marca_nombre', async () => {
    let executedSql = '';
    let executedParams = [];
    mock.method(db, 'query', async (sql, params) => {
      executedSql = sql;
      executedParams = params;
      return {
        rows: [
          {
            id: '7',
            titulo: 'RTX 4090',
            precio: '19899.00',
            stock: 5,
            categoria_nombre: 'Tarjetas Gráficas',
            marca_nombre: 'NVIDIA',
            imagenes: [{ id: 1, url: 'https://img/rtx.png', orden: 1 }],
            caracteristicas: [{ id: 1, nombre: 'VRAM', valor: '24 GB' }],
          },
        ],
      };
    });

    const res = await fetch(`${baseUrl}/7`);
    assert.equal(res.status, 200);
    assert.match(executedSql, /WHERE p\.id = \$1/);
    assert.match(executedSql, /LEFT JOIN marcas/i);
    assert.match(executedSql, /FROM producto_imagenes/i);
    assert.match(executedSql, /FROM producto_caracteristicas/i);
    assert.deepEqual(executedParams, ['7']);
    const body = await res.json();
    assert.equal(body.titulo, 'RTX 4090');
    assert.equal(body.marca_nombre, 'NVIDIA');
    assert.equal(body.stock, 5);
    assert.equal(body.imagenes.length, 1);
    assert.equal(body.caracteristicas[0].nombre, 'VRAM');
  });

  it('responde 404 cuando el producto no existe', async () => {
    mock.method(db, 'query', async () => ({ rows: [] }));

    const res = await fetch(`${baseUrl}/999`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, 'Producto no encontrado');
  });

  it('responde 400 con un id inválido sin consultar la base de datos', async () => {
    const queryMock = mock.method(db, 'query', async () => ({ rows: [] }));

    for (const id of ['abc', '0', '-1', '1.5']) {
      const res = await fetch(`${baseUrl}/${id}`);
      assert.equal(res.status, 400, `id "${id}" debería ser inválido`);
    }
    assert.equal(queryMock.mock.callCount(), 0);
  });
});
