import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');

describe('GET /api/auth/me', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/auth/me`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it('responde 401 si no se envía un JWT válido', async () => {
    const res = await fetch(baseUrl);
    assert.equal(res.status, 401);
  });

  it('responde 200 con los datos actuales del usuario autenticado (sin password_hash)', async () => {
    let queriedParams = null;
    mock.method(db, 'query', async (_sql, params) => {
      queriedParams = params;
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '21',
            nombre: 'Lucía',
            apellido: 'Gómez',
            email: 'lucia@silex.com',
            telefono: '987654321',
            rol: 'cliente',
            fecha_registro: '2026-11-26T00:00:00.000Z',
          },
        ],
      };
    });

    const token = signToken({ id_usuario: 21, email: 'lucia@silex.com', rol: 'cliente' });
    const res = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    assert.equal(res.status, 200);
    assert.deepEqual(queriedParams, [21]);

    const body = await res.json();
    assert.deepEqual(body, {
      user: {
        id_usuario: 21,
        nombre: 'Lucía',
        apellido: 'Gómez',
        email: 'lucia@silex.com',
        telefono: '987654321',
        rol: 'cliente',
        fecha_registro: '2026-11-26T00:00:00.000Z',
      },
    });
    assert.equal('password_hash' in body.user, false);

    mock.restoreAll();
  });

  it('responde 404 si el usuario del token ya no existe en la base de datos', async () => {
    mock.method(db, 'query', async () => ({ rowCount: 0, rows: [] }));

    const token = signToken({ id_usuario: 999, email: 'borrado@silex.com', rol: 'cliente' });
    const res = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    assert.equal(res.status, 404);
    mock.restoreAll();
  });

  it('PUT /api/auth/me actualiza perfil en BD y responde 409 si el email pertenece a otro usuario', async () => {
    const token = signToken({ id_usuario: 21, email: 'lucia@silex.com', rol: 'cliente' });

    mock.method(db, 'query', async (sql, params) => {
      if (sql.includes('SELECT 1 FROM usuarios')) {
        return { rowCount: 0, rows: [] };
      }
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '21',
            nombre: params[0],
            apellido: params[1],
            email: params[2],
            telefono: params[3],
            rol: 'cliente',
            fecha_registro: '2026-11-26T00:00:00.000Z',
          },
        ],
      };
    });

    const resOk = await fetch(baseUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        nombre: 'Lucía María',
        apellido: 'Gómez',
        email: 'lucia.nueva@silex.com',
        telefono: '911222333',
      }),
    });

    assert.equal(resOk.status, 200);
    const bodyOk = await resOk.json();
    assert.equal(bodyOk.user.nombre, 'Lucía María');
    assert.equal(bodyOk.user.email, 'lucia.nueva@silex.com');
    assert.equal(typeof bodyOk.token, 'string');
    mock.restoreAll();

    mock.method(db, 'query', async () => ({ rowCount: 1, rows: [{ '?column?': 1 }] }));
    const res409 = await fetch(baseUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        nombre: 'Lucía',
        email: 'ocupado@silex.com',
      }),
    });
    assert.equal(res409.status, 409);
    mock.restoreAll();
  });
});
