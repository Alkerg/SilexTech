import assert from 'node:assert/strict';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { shippingConfig } = await import('../src/config/env.js');
const { signToken } = await import('../src/utils/auth.utils.js');

const token = signToken({ id_usuario: '21', email: 'lucia@silex.com', rol: 'cliente' });
const auth = { Authorization: `Bearer ${token}` };

describe('GET /api/cart', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it('responde 401 sin token', async () => {
    const res = await fetch(`${baseUrl}/api/cart`);
    assert.equal(res.status, 401);
  });

  it('GET /api/cart/config es público y devuelve la configuración de envío', async () => {
    const res = await fetch(`${baseUrl}/api/cart/config`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), shippingConfig);
  });

  it('devuelve carrito vacío con totales en 0 cuando el usuario no tiene ítems', async () => {
    mock.method(db, 'query', async (_sql, params) => {
      assert.deepEqual(params, ['21']);
      return { rows: [] };
    });

    const res = await fetch(`${baseUrl}/api/cart`, { headers: auth });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {
      items: [],
      total_items: 0,
      subtotal: 0,
      envio: 0,
      envio_gratis_desde: shippingConfig.freeFrom,
      total: 0,
    });
  });

  it('calcula precios actuales, subtotales y cobra envío debajo del umbral', async () => {
    mock.method(db, 'query', async () => ({
      rows: [
        {
          id: '10',
          product_id: '7',
          quantity: 2,
          titulo: 'Mouse Gamer',
          precio: '40.00',
          en_oferta: true,
          precio_oferta: '25.50',
          stock: 15,
          precio_actual: '25.50',
          imagen_url: 'https://img/mouse.png',
        },
      ],
    }));

    const res = await fetch(`${baseUrl}/api/cart`, { headers: auth });
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.total_items, 2);
    assert.equal(body.subtotal, 51);
    assert.equal(body.envio, shippingConfig.flatRate);
    assert.equal(body.total, Math.round((51 + shippingConfig.flatRate) * 100) / 100);
    assert.deepEqual(body.items[0], {
      id: 10,
      product_id: 7,
      titulo: 'Mouse Gamer',
      imagen_url: 'https://img/mouse.png',
      quantity: 2,
      stock: 15,
      precio: 40,
      en_oferta: true,
      precio_oferta: 25.5,
      precio_actual: 25.5,
      subtotal: 51,
    });
  });

  it('aplica envío gratis cuando el subtotal alcanza el umbral configurado', async () => {
    const precioAlto = Math.max(shippingConfig.freeFrom, 100);
    mock.method(db, 'query', async () => ({
      rows: [
        {
          id: '11',
          product_id: '9',
          quantity: 1,
          titulo: 'Monitor OLED',
          precio: String(precioAlto),
          en_oferta: false,
          precio_oferta: null,
          stock: 4,
          precio_actual: String(precioAlto),
          imagen_url: null,
        },
      ],
    }));

    const res = await fetch(`${baseUrl}/api/cart`, { headers: auth });
    assert.equal(res.status, 200);
    const body = await res.json();

    assert.equal(body.subtotal, precioAlto);
    assert.equal(body.envio, 0);
    assert.equal(body.total, precioAlto);
  });
});
