import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { comparePassword, verifyToken } = await import('../src/utils/auth.utils.js');

describe('POST /api/auth/register', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/auth/register`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    await new Promise((resolve) => server.close(resolve));
  });

  it('responde 400 cuando los datos son inválidos', async () => {
    const casos = [
      { nombre: '', email: 'ana@test.com', password: 'password123' },
      { nombre: 'Ana', email: 'correo-invalido', password: 'password123' },
      { nombre: 'Ana', email: 'ana@test.com', password: '123' },
    ];

    for (const payload of casos) {
      const res = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(typeof body.error, 'string');
    }
  });

  it('responde 201, hashea password, normaliza email y retorna user + token sin password_hash', async () => {
    let insertedParams = null;

    mock.method(db, 'query', async (sql, params) => {
      if (sql.includes('SELECT 1 FROM usuarios')) {
        return { rowCount: 0, rows: [] };
      }
      insertedParams = params;
      return {
        rowCount: 1,
        rows: [
          {
            id_usuario: '42',
            nombre: params[0],
            apellido: params[1],
            email: params[2],
            telefono: params[4],
            rol: 'cliente',
            fecha_registro: '2026-11-26T00:00:00.000Z',
          },
        ],
      };
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: '  Ana ',
        apellido: ' Pérez ',
        email: '  ANA.Perez@Test.COM ',
        password: 'miPasswordSegura',
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();

    assert.equal(body.user.id_usuario, 42);
    assert.equal(body.user.nombre, 'Ana');
    assert.equal(body.user.apellido, 'Pérez');
    assert.equal(body.user.email, 'ana.perez@test.com');
    assert.equal('password_hash' in body.user, false);

    assert.notEqual(insertedParams[3], 'miPasswordSegura');
    assert.equal(await comparePassword('miPasswordSegura', insertedParams[3]), true);

    const decoded = verifyToken(body.token);
    assert.equal(decoded.id_usuario, 42);
    assert.equal(decoded.email, 'ana.perez@test.com');

    mock.restoreAll();
  });

  it('responde 409 si el correo ya existe en la consulta previa', async () => {
    mock.method(db, 'query', async () => ({ rowCount: 1, rows: [{ '?column?': 1 }] }));

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Ana',
        email: 'duplicado@test.com',
        password: 'password123',
      }),
    });

    assert.equal(res.status, 409);
    const body = await res.json();
    assert.match(body.error, /ya está registrado/i);

    mock.restoreAll();
  });

  it('responde 409 si ocurre colisión concurrente unique_violation (23505)', async () => {
    mock.method(db, 'query', async (sql) => {
      if (sql.includes('SELECT 1 FROM usuarios')) {
        return { rowCount: 0, rows: [] };
      }
      const pgErr = new Error('duplicate key value violates unique constraint');
      pgErr.code = '23505';
      throw pgErr;
    });

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: 'Ana',
        email: 'race@test.com',
        password: 'password123',
      }),
    });

    assert.equal(res.status, 409);
    mock.restoreAll();
  });
});
