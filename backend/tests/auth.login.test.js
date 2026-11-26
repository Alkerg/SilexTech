import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { hashPassword, verifyToken } = await import('../src/utils/auth.utils.js');

describe('POST /api/auth/login', () => {
  let server;
  let baseUrl;
  let validHash;

  before(async () => {
    validHash = await hashPassword('claveCorrecta123');
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/auth/login`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it('responde 400 cuando faltan campos o el email es inválido', async () => {
    const casos = [
      { email: '', password: '123' },
      { email: 'no-es-correo', password: '123' },
      { email: 'ana@test.com', password: '' },
    ];

    for (const payload of casos) {
      const res = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
    }
  });

  it('responde 200 con user (sin password_hash) y token válido', async () => {
    mock.method(db, 'query', async () => ({
      rowCount: 1,
      rows: [
        {
          id_usuario: '7',
          nombre: 'Carlos',
          apellido: 'Rojas',
          email: 'carlos@test.com',
          password_hash: validHash,
          telefono: '999888777',
          rol: 'cliente',
          fecha_registro: '2026-11-26T00:00:00.000Z',
        },
      ],
    }));

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: '  CARLOS@Test.com ',
        password: 'claveCorrecta123',
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.user.id_usuario, 7);
    assert.equal(body.user.nombre, 'Carlos');
    assert.equal(body.user.email, 'carlos@test.com');
    assert.equal('password_hash' in body.user, false);

    const decoded = verifyToken(body.token);
    assert.equal(decoded.id_usuario, 7);
    assert.equal(decoded.email, 'carlos@test.com');
    assert.equal(decoded.rol, 'cliente');

    mock.restoreAll();
  });

  it('responde 401 si el usuario no existe, no tiene password_hash (Google) o la clave no coincide', async () => {
    // 1. Usuario inexistente
    mock.method(db, 'query', async () => ({ rowCount: 0, rows: [] }));
    let res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nadie@test.com', password: 'claveCorrecta123' }),
    });
    assert.equal(res.status, 401);
    mock.restoreAll();

    // 2. Usuario registrado solo con Google (password_hash null)
    mock.method(db, 'query', async () => ({
      rowCount: 1,
      rows: [{ id_usuario: '8', nombre: 'G', apellido: null, email: 'g@test.com', password_hash: null, rol: 'cliente' }],
    }));
    res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'g@test.com', password: 'claveCorrecta123' }),
    });
    assert.equal(res.status, 401);
    mock.restoreAll();

    // 3. Clave incorrecta
    mock.method(db, 'query', async () => ({
      rowCount: 1,
      rows: [{ id_usuario: '7', nombre: 'Carlos', apellido: 'Rojas', email: 'carlos@test.com', password_hash: validHash, rol: 'cliente' }],
    }));
    res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'carlos@test.com', password: 'claveIncorrecta' }),
    });
    assert.equal(res.status, 401);
    mock.restoreAll();
  });
});
