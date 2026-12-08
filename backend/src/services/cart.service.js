import db from '../config/db.js';
import { calcularEnvio, shippingConfig } from '../config/env.js';
import { PRECIO_FINAL } from './product.service.js';

export const CANTIDAD_MAXIMA = 99;

export class CartError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.name = 'CartError';
    this.status = status;
    this.detalles = detalles;
  }
}

const redondear = (n) => Math.round(n * 100) / 100;

const SELECT_ITEMS_CARRITO = `
  SELECT
    ci.id,
    ci.product_id,
    ci.quantity,
    p.titulo,
    p.precio,
    p.en_oferta,
    p.precio_oferta,
    p.stock,
    (${PRECIO_FINAL}) AS precio_actual,
    COALESCE(
      p.imagen_url,
      (SELECT img.url FROM producto_imagenes img WHERE img.producto_id = p.id ORDER BY img.orden LIMIT 1)
    ) AS imagen_url
  FROM carts c
  JOIN cart_items ci ON ci.cart_id = c.id
  JOIN productos p ON p.id = ci.product_id
  WHERE c.user_id = $1
  ORDER BY ci.id ASC
`;

export async function obtenerPorUsuario(userId, client = db) {
  const { rows } = await client.query(SELECT_ITEMS_CARRITO, [userId]);

  const items = rows.map((row) => {
    const quantity = Number(row.quantity);
    const precio_actual = Number(row.precio_actual);
    return {
      id: Number(row.id),
      product_id: Number(row.product_id),
      titulo: row.titulo,
      imagen_url: row.imagen_url ?? null,
      quantity,
      stock: Number(row.stock),
      precio: Number(row.precio),
      en_oferta: Boolean(row.en_oferta),
      precio_oferta: row.precio_oferta === null ? null : Number(row.precio_oferta),
      precio_actual,
      subtotal: redondear(precio_actual * quantity),
    };
  });

  const total_items = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = redondear(items.reduce((acc, item) => acc + item.subtotal, 0));
  const envio = redondear(calcularEnvio(subtotal));
  const total = redondear(subtotal + envio);

  return {
    items,
    total_items,
    subtotal,
    envio,
    envio_gratis_desde: shippingConfig.freeFrom,
    total,
  };
}

export async function agregarItem(userId, productId, quantity = 1) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: productos } = await client.query(
      'SELECT id, stock FROM productos WHERE id = $1',
      [productId]
    );
    if (productos.length === 0) {
      throw new CartError(404, 'Producto no encontrado');
    }

    const { rows: carts } = await client.query(
      `INSERT INTO carts (user_id)
       VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING id`,
      [userId]
    );
    const cartId = carts[0].id;

    const { rows: existentes } = await client.query(
      'SELECT quantity FROM cart_items WHERE cart_id = $1 AND product_id = $2 FOR UPDATE',
      [cartId, productId]
    );
    const nuevaCantidad = (existentes[0] ? Number(existentes[0].quantity) : 0) + quantity;
    const stock = Number(productos[0].stock);

    if (nuevaCantidad > CANTIDAD_MAXIMA) {
      throw new CartError(400, `No se pueden agregar más de ${CANTIDAD_MAXIMA} unidades de un mismo producto`);
    }
    if (nuevaCantidad > stock) {
      throw new CartError(409, 'Stock insuficiente para el producto solicitado', {
        stock_disponible: stock,
      });
    }

    await client.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity, updated_at = NOW()`,
      [cartId, productId, quantity]
    );

    const carrito = await obtenerPorUsuario(userId, client);
    await client.query('COMMIT');
    return carrito;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function actualizarCantidad(userId, productId, quantity) {
  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      `SELECT ci.id, p.stock
       FROM carts c
       JOIN cart_items ci ON ci.cart_id = c.id
       JOIN productos p ON p.id = ci.product_id
       WHERE c.user_id = $1 AND ci.product_id = $2
       FOR UPDATE OF ci`,
      [userId, productId]
    );
    if (rows.length === 0) {
      throw new CartError(404, 'Producto no encontrado en el carrito');
    }

    const stock = Number(rows[0].stock);
    if (quantity > stock) {
      throw new CartError(409, 'Stock insuficiente para el producto solicitado', {
        stock_disponible: stock,
      });
    }

    await client.query(
      'UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2',
      [quantity, rows[0].id]
    );

    const carrito = await obtenerPorUsuario(userId, client);
    await client.query('COMMIT');
    return carrito;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function eliminarItem(userId, productId) {
  const { rows } = await db.query(
    `DELETE FROM cart_items ci
     USING carts c
     WHERE ci.cart_id = c.id
       AND c.user_id = $1
       AND ci.product_id = $2
     RETURNING ci.id`,
    [userId, productId]
  );
  if (rows.length === 0) {
    throw new CartError(404, 'Producto no encontrado en el carrito');
  }
  return obtenerPorUsuario(userId);
}
