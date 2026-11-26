import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';
process.env.AUTH_LOGIN_MAX = '3';
process.env.AUTH_REGISTER_MAX = '3';

const { default: app } = await import('../app.js');

describe('Rate limit en login y registro', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/auth`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it('bloquea con 429 en /login al superar el límite sin afectar el contador independiente de /register', async () => {
    for (let i = 0; i < 3; i += 1) {
      const res = await fetch(`${baseUrl}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 400);
    }

    const bloqueadoLogin = await fetch(`${baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(bloqueadoLogin.status, 429);
    assert.ok(bloqueadoLogin.headers.get('ratelimit-limit'));
    const bodyLogin = await bloqueadoLogin.json();
    assert.match(bodyLogin.error, /Demasiados intentos de inicio de sesión/i);

    // /register tiene su propio contador y aún permite 3 intentos antes del 429
    for (let i = 0; i < 3; i += 1) {
      const res = await fetch(`${baseUrl}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(res.status, 400);
    }

    const bloqueadoRegister = await fetch(`${baseUrl}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(bloqueadoRegister.status, 429);
    const bodyRegister = await bloqueadoRegister.json();
    assert.match(bodyRegister.error, /Demasiados intentos de registro/i);
  });
});
