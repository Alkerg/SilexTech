import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import environment, { calcularEnvio, shippingConfig } from '../src/config/env.js';

describe('Regla de envío en config', () => {
  it('expone tarifa fija y umbral de envío gratis en environment.SHIPPING', () => {
    assert.deepEqual(environment.SHIPPING, shippingConfig);
    assert.ok(Number.isFinite(shippingConfig.flatRate) && shippingConfig.flatRate >= 0);
    assert.ok(Number.isFinite(shippingConfig.freeFrom) && shippingConfig.freeFrom >= 0);
  });

  it('cobra tarifa fija por debajo del monto mínimo y 0 desde ese monto o con carrito vacío', () => {
    const regla = { flatRate: 9.99, freeFrom: 100 };
    assert.equal(calcularEnvio(0, regla), 0);
    assert.equal(calcularEnvio(-10, regla), 0);
    assert.equal(calcularEnvio(99.99, regla), 9.99);
    assert.equal(calcularEnvio(100, regla), 0);
    assert.equal(calcularEnvio(250, regla), 0);
  });
});
