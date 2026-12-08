import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calcularSubtotalItem, calcularTotales, redondearMoneda } from '../src/services/pricing.service.js';

describe('pricing.service', () => {
  const regla = { flatRate: 9.99, freeFrom: 100 };

  it('redondea montos a 2 decimales sin ruido de punto flotante', () => {
    assert.equal(redondearMoneda(0.1 + 0.2), 0.3);
    assert.equal(calcularSubtotalItem(19.99, 3), 59.97);
  });

  it('devuelve todos los totales en 0 para un carrito vacío', () => {
    assert.deepEqual(calcularTotales([], regla), {
      total_items: 0,
      subtotal: 0,
      envio: 0,
      envio_gratis_desde: 100,
      total: 0,
    });
  });

  it('suma subtotales y cobra tarifa fija cuando subtotal < freeFrom', () => {
    const totales = calcularTotales(
      [
        { precio_actual: 19.99, quantity: 2 },
        { precio_actual: 10.01, quantity: 1 },
      ],
      regla
    );
    assert.deepEqual(totales, {
      total_items: 3,
      subtotal: 49.99,
      envio: 9.99,
      envio_gratis_desde: 100,
      total: 59.98,
    });
  });

  it('aplica envío gratis cuando subtotal >= freeFrom', () => {
    const enUmbral = calcularTotales([{ subtotal: 100, quantity: 2 }], regla);
    assert.deepEqual(enUmbral, {
      total_items: 2,
      subtotal: 100,
      envio: 0,
      envio_gratis_desde: 100,
      total: 100,
    });

    const porEncima = calcularTotales([{ precio_actual: 75.5, quantity: 2 }], regla);
    assert.equal(porEncima.subtotal, 151);
    assert.equal(porEncima.envio, 0);
    assert.equal(porEncima.total, 151);
  });
});
