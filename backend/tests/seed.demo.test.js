import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import bcrypt from 'bcrypt';
import { DEMO_USER, seedDemoUser } from '../src/database/seed.js';

describe('Seed de usuario demo', () => {
  it('inserta/actualiza el usuario demo con email en minúsculas y password hasheada con bcrypt', async () => {
    let executedSql = '';
    let executedParams = [];

    const fakeDb = {
      query: async (sql, params) => {
        executedSql = sql;
        executedParams = params;
        return { rowCount: 1 };
      },
    };

    await seedDemoUser(fakeDb);

    assert.match(executedSql, /INSERT INTO usuarios/i);
    assert.match(executedSql, /ON CONFLICT \(email\) DO UPDATE/i);
    assert.equal(executedParams[0], DEMO_USER.nombre);
    assert.equal(executedParams[2], 'demo@silextech.com');
    assert.notEqual(executedParams[3], DEMO_USER.password);
    assert.equal(await bcrypt.compare(DEMO_USER.password, executedParams[3]), true);
    assert.equal(executedParams[5], 'cliente');
  });
});
