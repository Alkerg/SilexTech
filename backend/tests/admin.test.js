import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, afterEach, before, describe, it, mock } from 'node:test';

process.env.JWT_SECRET ||= 'test-jwt-secret';

const { default: db } = await import('../src/config/db.js');
const { default: app } = await import('../app.js');
const { signToken } = await import('../src/utils/auth.utils.js');
const { UPLOADS_DIR } = await import('../src/services/upload.service.js');

const PNG_1X1_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

describe('API Admin (productos, stock, ofertas, banners y uploads)', () => {
  let server;
  let baseUrl;
  const adminToken = signToken({ id_usuario: 1, email: 'admin@silextech.com', rol: 'admin' });
  const clienteToken = signToken({ id_usuario: 2, email: 'cliente@silextech.com', rol: 'cliente' });
  const archivosCreados = [];

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api`;
        resolve();
      });
    });
  });

  afterEach(() => {
    mock.restoreAll();
  });

  after(async () => {
    for (const file of archivosCreados) {
      await fs.unlink(file).catch(() => {});
    }
    await new Promise((resolve) => server.close(resolve));
  });

  it('bloquea con 401 sin token y con 403 si el usuario no es admin', async () => {
    const sinToken = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo: 'Test', precio: 100 }),
    });
    assert.equal(sinToken.status, 401);

    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) {
        return { rows: [{ rol: 'cliente' }] };
      }
      throw new Error(`Query inesperada: ${sql}`);
    });

    const comoCliente = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${clienteToken}`,
      },
      body: JSON.stringify({ titulo: 'Test', precio: 100 }),
    });
    assert.equal(comoCliente.status, 403);
  });

  it('permite al admin crear un producto y rechaza ofertas con precio_oferta >= precio', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      if (/INSERT INTO productos/i.test(sql)) return { rows: [{ id: 42 }] };
      return {
        rows: [
          {
            id: 42,
            titulo: 'RTX 5080',
            precio: '1299.00',
            en_oferta: true,
            precio_oferta: '1099.00',
            en_carrusel: true,
            orden_carrusel: 1,
            stock: 5,
            activo: true,
            imagenes: [],
            caracteristicas: [],
          },
        ],
      };
    });

    const ofertaInvalida = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        titulo: 'RTX 5080',
        precio: 1000,
        en_oferta: true,
        precio_oferta: 1200,
      }),
    });
    assert.equal(ofertaInvalida.status, 400);

    const valido = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        titulo: 'RTX 5080',
        precio: 1299,
        stock: 5,
        en_oferta: true,
        precio_oferta: 1099,
        en_carrusel: true,
        orden_carrusel: 1,
      }),
    });
    assert.equal(valido.status, 201);
    const body = await valido.json();
    assert.equal(body.id, 42);
    assert.equal(body.en_carrusel, true);
  });

  it('permite al admin reponer stock y desactivar (remover) un producto', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      if (/SET stock = stock \+ \$2/i.test(sql)) {
        return { rows: [{ id: 7, titulo: 'RTX 4090', stock: 15 }] };
      }
      if (/SET activo = FALSE/i.test(sql)) {
        return { rows: [{ id: 7, titulo: 'RTX 4090', activo: false }] };
      }
      return { rows: [] };
    });

    const restock = await fetch(`${baseUrl}/productos/7/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ cantidad: 10 }),
    });
    assert.equal(restock.status, 200);
    const restockBody = await restock.json();
    assert.equal(restockBody.stock, 15);

    const remove = await fetch(`${baseUrl}/productos/7`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(remove.status, 200);
    const removeBody = await remove.json();
    assert.equal(removeBody.producto.activo, false);
  });

  it('permite al admin crear, actualizar y eliminar banners', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      if (/INSERT INTO banners/i.test(sql)) {
        return {
          rows: [{ id: 10, titulo: 'Cyber Week', imagen: 'https://img/cyber.jpg', enlace: '/buscar', orden: 1, activo: true }],
        };
      }
      if (/SELECT id, imagen, titulo/i.test(sql)) {
        return {
          rows: [{ id: 10, titulo: 'Cyber Week', imagen: 'https://img/cyber.jpg', enlace: '/buscar', orden: 1, activo: true }],
        };
      }
      if (/UPDATE banners/i.test(sql)) {
        return {
          rows: [{ id: 10, titulo: 'Cyber Week', imagen: 'https://img/cyber.jpg', enlace: '/buscar', orden: 1, activo: false }],
        };
      }
      if (/DELETE FROM banners/i.test(sql)) {
        return { rows: [{ id: 10, titulo: 'Cyber Week' }] };
      }
      return { rows: [] };
    });

    const creado = await fetch(`${baseUrl}/banners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ titulo: 'Cyber Week', imagen: 'https://img/cyber.jpg', enlace: '/buscar', orden: 1 }),
    });
    assert.equal(creado.status, 201);

    const actualizado = await fetch(`${baseUrl}/banners/10`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ activo: false }),
    });
    assert.equal(actualizado.status, 200);
    assert.equal((await actualizado.json()).activo, false);

    const eliminado = await fetch(`${baseUrl}/banners/10`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(eliminado.status, 200);
  });

  it('permite al admin subir imágenes válidas y rechaza archivos con firma inválida', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      return { rows: [] };
    });

    const invalido = await fetch(`${baseUrl}/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ dataUrl: 'data:image/png;base64,bm90LWEtcG5n' }),
    });
    assert.equal(invalido.status, 400);

    const valido = await fetch(`${baseUrl}/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ dataUrl: `data:image/png;base64,${PNG_1X1_BASE64}` }),
    });
    assert.equal(valido.status, 201);
    const body = await valido.json();
    assert.match(body.url, /\/uploads\/[a-f0-9-]+\.png$/);

    const nombre = body.url.split('/uploads/')[1];
    archivosCreados.push(path.join(UPLOADS_DIR, nombre));
  });

  it('permite al admin listar usuarios y cambiar roles, pero impide cambiar su propio rol', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      if (/SELECT id_usuario, nombre/i.test(sql)) {
        return {
          rows: [
            { id_usuario: 1, nombre: 'Admin', apellido: '', email: 'admin@silextech.com', telefono: null, rol: 'admin', fecha_registro: null },
            { id_usuario: 2, nombre: 'Ana', apellido: 'Paz', email: 'ana@silextech.com', telefono: null, rol: 'cliente', fecha_registro: null },
          ],
        };
      }
      if (/UPDATE usuarios\s+SET rol/i.test(sql)) {
        return {
          rows: [
            { id_usuario: 2, nombre: 'Ana', apellido: 'Paz', email: 'ana@silextech.com', telefono: null, rol: 'admin', fecha_registro: null },
          ],
        };
      }
      return { rows: [] };
    });

    const lista = await fetch(`${baseUrl}/auth/users`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(lista.status, 200);
    assert.equal((await lista.json()).length, 2);

    const autoCambio = await fetch(`${baseUrl}/auth/users/1/rol`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rol: 'cliente' }),
    });
    assert.equal(autoCambio.status, 400);

    const rolInvalido = await fetch(`${baseUrl}/auth/users/2/rol`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rol: 'superadmin' }),
    });
    assert.equal(rolInvalido.status, 400);

    const promover = await fetch(`${baseUrl}/auth/users/2/rol`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ rol: 'admin' }),
    });
    assert.equal(promover.status, 200);
    assert.equal((await promover.json()).user.rol, 'admin');
  });

  it('impide comprar o agregar al carrito productos removidos (filtra activo = TRUE)', async () => {
    const sqlEjecutados = [];
    const mockClient = {
      query: async (sql) => {
        sqlEjecutados.push(sql);
        if (/INSERT INTO carts/i.test(sql)) return { rows: [{ id: 1 }] };
        return { rows: [] };
      },
      release: () => {},
    };
    mock.method(db.pool, 'connect', async () => mockClient);

    const addCart = await fetch(`${baseUrl}/cart/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clienteToken}` },
      body: JSON.stringify({ product_id: 7, quantity: 1 }),
    });
    assert.equal(addCart.status, 404);
    assert.ok(sqlEjecutados.some((sql) => /FROM productos WHERE id = \$1 AND activo = TRUE/i.test(sql)));

    sqlEjecutados.length = 0;
    const crearPedido = await fetch(`${baseUrl}/pedidos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${clienteToken}` },
      body: JSON.stringify({ items: [{ id_producto: 7, cantidad: 1 }] }),
    });
    assert.equal(crearPedido.status, 404);
    assert.ok(sqlEjecutados.some((sql) => /WHERE p\.id = ANY\(\$1::bigint\[\]\) AND p\.activo = TRUE/i.test(sql)));
  });

  it('rechaza con 400 valores numéricos fuera de rango (precio, stock, cantidad y orden)', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      throw new Error(`No debería consultar BD con valores fuera de rango: ${sql}`);
    });

    const precioExcesivo = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ titulo: 'Test', precio: 999_999_999_999 }),
    });
    assert.equal(precioExcesivo.status, 400);

    const stockExcesivo = await fetch(`${baseUrl}/productos/7/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ stock: 3_000_000_000 }),
    });
    assert.equal(stockExcesivo.status, 400);

    const cantidadExcesiva = await fetch(`${baseUrl}/productos/7/stock`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ cantidad: 2_147_483_647 }),
    });
    assert.equal(cantidadExcesiva.status, 400);

    const ordenBannerExcesivo = await fetch(`${baseUrl}/banners`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ titulo: 'Promo', imagen: 'https://img/a.jpg', orden: 3_000_000_000 }),
    });
    assert.equal(ordenBannerExcesivo.status, 400);
  });

  it('devuelve 400 ante JSON malformado en lugar de 500', async () => {
    const res = await fetch(`${baseUrl}/productos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: '{ json-invalido',
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.match(body.error, /JSON malformado/i);
  });

  it('rechaza enlaces protocol-relative (//evil.com) en banners para evitar open redirect', async () => {
    mock.method(db, 'query', async (sql) => {
      if (/SELECT rol FROM usuarios/i.test(sql)) return { rows: [{ rol: 'admin' }] };
      throw new Error(`No debería consultar BD con enlace inválido: ${sql}`);
    });

    for (const enlace of ['//evil.com', '/\\evil.com', 'javascript:alert(1)']) {
      const res = await fetch(`${baseUrl}/banners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ titulo: 'Promo', imagen: 'https://img/a.jpg', enlace }),
      });
      assert.equal(res.status, 400, `enlace "${enlace}" debería ser rechazado`);
    }
  });

  it('restringe CORS solo a orígenes permitidos', async () => {
    const permitido = await fetch(`${baseUrl.replace('/api', '')}/`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(permitido.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const bloqueado = await fetch(`${baseUrl.replace('/api', '')}/`, {
      headers: { Origin: 'https://sitio-no-autorizado.com' },
    });
    assert.equal(bloqueado.headers.get('access-control-allow-origin'), null);
  });
});
