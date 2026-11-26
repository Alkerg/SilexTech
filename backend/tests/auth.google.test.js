import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';
process.env.GOOGLE_CLIENT_ID ||= 'test-google-client-id.apps.googleusercontent.com';

const { default: db } = await import('../src/config/db.js');
const { googleClient } = await import('../src/services/auth.service.js');
const { verifyToken } = await import('../src/utils/auth.utils.js');
const { default: app } = await import('../app.js');

describe('POST /api/auth/google', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/auth/google`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it('responde 400 si no se envía el ID token', async () => {
    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
  });

  it('responde 401 si google-auth-library rechaza el token o email_verified es false', async () => {
    mock.method(googleClient, 'verifyIdToken', async () => {
      throw new Error('Invalid token signature');
    });

    let res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'token-falso' }),
    });
    assert.equal(res.status, 401);
    mock.restoreAll();

    mock.method(googleClient, 'verifyIdToken', async () => ({
      getPayload: () => ({
        sub: 'google-123',
        email: 'user@gmail.com',
        email_verified: false,
      }),
    }));

    res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'token-sin-verificar' }),
    });
    assert.equal(res.status, 401);
    mock.restoreAll();
  });

  it('crea un usuario nuevo con google_id si no existe y retorna { user, token }', async () => {
    let verifyOptions = null;
    mock.method(googleClient, 'verifyIdToken', async (opts) => {
      verifyOptions = opts;
      return {
        getPayload: () => ({
          sub: 'google-sub-999',
          email: 'Nuevo.Usuario@Gmail.com',
          email_verified: true,
          given_name: 'Elena',
          family_name: 'Torres',
        }),
      };
    });

    mock.method(db, 'query', async (sql, params) => {
      if (sql.includes('SELECT')) {
        return { rowCount: 0, rows: [] };
      }
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '30',
            nombre: params[0],
            apellido: params[1],
            email: params[2],
            telefono: null,
            rol: 'cliente',
            fecha_registro: '2026-11-26T00:00:00.000Z',
          },
        ],
      };
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'google-id-token-valido' }),
    });

    assert.equal(res.status, 200);
    assert.equal(verifyOptions.idToken, 'google-id-token-valido');
    assert.equal(verifyOptions.audience, process.env.GOOGLE_CLIENT_ID);

    const body = await res.json();
    assert.equal(body.user.id_usuario, 30);
    assert.equal(body.user.nombre, 'Elena');
    assert.equal(body.user.apellido, 'Torres');
    assert.equal(body.user.email, 'nuevo.usuario@gmail.com');

    const decoded = verifyToken(body.token);
    assert.equal(decoded.id_usuario, 30);

    mock.restoreAll();
  });

  it('vincula google_id automáticamente si el correo ya existía por registro tradicional', async () => {
    mock.method(googleClient, 'verifyIdToken', async () => ({
      getPayload: () => ({
        sub: 'google-sub-link',
        email: 'existente@silex.com',
        email_verified: true,
        given_name: 'Mario',
      }),
    }));

    let updatedGoogleId = null;
    mock.method(db, 'query', async (sql, params) => {
      if (sql.includes('SELECT')) {
        return {
          rowCount: 1,
          rows: [
            {
              id_usuario: '12',
              nombre: 'Mario',
              apellido: 'Díaz',
              email: 'existente@silex.com',
              telefono: null,
              rol: 'cliente',
              fecha_registro: '2026-11-20T00:00:00.000Z',
              google_id: null,
            },
          ],
        };
      }
      updatedGoogleId = params[0];
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '12',
            nombre: 'Mario',
            apellido: 'Díaz',
            email: 'existente@silex.com',
            telefono: null,
            rol: 'cliente',
            fecha_registro: '2026-11-20T00:00:00.000Z',
          },
        ],
      };
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: 'token-cuenta-existente' }),
    });

    assert.equal(res.status, 200);
    assert.equal(updatedGoogleId, 'google-sub-link');
    const body = await res.json();
    assert.equal(body.user.id_usuario, 12);

    mock.restoreAll();
  });

  it('inicia sesión directo sin UPDATE ni INSERT si google_id ya coincide', async () => {
    mock.method(googleClient, 'verifyIdToken', async () => ({
      getPayload: () => ({
        sub: 'google-sub-existente',
        email: 'ya.vinculado@silex.com',
        email_verified: true,
      }),
    }));

    let queryCount = 0;
    mock.method(db, 'query', async () => {
      queryCount += 1;
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '18',
            nombre: 'Sofía',
            apellido: 'Luna',
            email: 'ya.vinculado@silex.com',
            telefono: null,
            rol: 'cliente',
            fecha_registro: '2026-11-21T00:00:00.000Z',
            google_id: 'google-sub-existente',
          },
        ],
      };
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'token-recurrente' }),
    });

    assert.equal(res.status, 200);
    assert.equal(queryCount, 1);
    const body = await res.json();
    assert.equal(body.user.id_usuario, 18);

    mock.restoreAll();
  });

  it('responde 409 si el email ya está vinculado a un google_id distinto, y resuelve colisiones 23505', async () => {
    mock.method(googleClient, 'verifyIdToken', async () => ({
      getPayload: () => ({
        sub: 'google-otro',
        email: 'conflicto@silex.com',
        email_verified: true,
      }),
    }));

    mock.method(db, 'query', async () => ({
      rowCount: 1,
      rows: [
        {
          id_usuario: '25',
          nombre: 'Pedro',
          apellido: null,
          email: 'conflicto@silex.com',
          rol: 'cliente',
          google_id: 'google-original',
        },
      ],
    }));

    const resConflicto = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'token-conflicto' }),
    });
    assert.equal(resConflicto.status, 409);
    mock.restoreAll();

    // Colisión concurrente 23505 en doble clic de primer login con Google
    mock.method(googleClient, 'verifyIdToken', async () => ({
      getPayload: () => ({
        sub: 'google-race',
        email: 'race.google@silex.com',
        email_verified: true,
        given_name: 'Ana',
      }),
    }));

    let selectCall = 0;
    mock.method(db, 'query', async (sql) => {
      if (sql.includes('SELECT')) {
        selectCall += 1;
        if (selectCall === 1) return { rowCount: 0, rows: [] };
        return {
          rowCount: 1,
          rows: [
            {
              id_usuario: '44',
              nombre: 'Ana',
              apellido: null,
              email: 'race.google@silex.com',
              telefono: null,
              rol: 'cliente',
              fecha_registro: '2026-11-26T00:00:00.000Z',
              google_id: 'google-race',
            },
          ],
        };
      }
      const err = new Error('duplicate key value');
      err.code = '23505';
      throw err;
    });

    const resRace = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'token-race' }),
    });
    assert.equal(resRace.status, 200);
    const bodyRace = await resRace.json();
    assert.equal(bodyRace.user.id_usuario, 44);

    mock.restoreAll();
  });
});
