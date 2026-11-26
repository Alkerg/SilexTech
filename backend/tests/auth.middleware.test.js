import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { requireAuth } = await import('../src/middleware/auth.middleware.js');
const { signToken } = await import('../src/utils/auth.utils.js');

describe('Middleware requireAuth', () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = express();
    app.get('/privado', requireAuth, (req, res) => {
      res.json({ user: req.user });
    });

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/privado`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('responde 401 cuando falta el header Authorization o tiene formato inválido', async () => {
    const sinHeader = await fetch(baseUrl);
    assert.equal(sinHeader.status, 401);

    for (const header of ['Basic abc123', 'Bearer', 'Bearer a b']) {
      const res = await fetch(baseUrl, { headers: { Authorization: header } });
      assert.equal(res.status, 401);
    }
  });

  it('responde 401 cuando el token está adulterado o expirado', async () => {
    const invalido = jwt.sign({ id_usuario: 1 }, 'otro-secreto');
    const resInvalido = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${invalido}` },
    });
    assert.equal(resInvalido.status, 401);

    const expirado = jwt.sign({ id_usuario: 1, email: 'a@b.com', rol: 'cliente' }, process.env.JWT_SECRET, {
      expiresIn: -10,
    });
    const resExpirado = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${expirado}` },
    });
    assert.equal(resExpirado.status, 401);
    const body = await resExpirado.json();
    assert.match(body.error, /expirado/i);
  });

  it('adjunta req.user y deja pasar la petición con un JWT válido', async () => {
    const token = signToken({ id_usuario: 15, email: 'cliente@silex.com', rol: 'cliente' });
    const res = await fetch(baseUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.user, {
      id_usuario: 15,
      email: 'cliente@silex.com',
      rol: 'cliente',
    });
  });
});
