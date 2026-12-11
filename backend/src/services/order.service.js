import db from '../config/db.js';
import { calcularEnvio } from '../config/env.js';
import { redondearMoneda } from './pricing.service.js';
import { PRECIO_FINAL } from './product.service.js';

export class PedidoError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.name = 'PedidoError';
    this.status = status;
    this.detalles = detalles;
  }
}

// Un pedido con sus artículos y los datos del producto necesarios para mostrarlos.
const SELECT_PEDIDO = `
  SELECT
    pe.id_pedido,
    pe.id_usuario,
    pe.fecha_pedido,
    pe.estado,
    pe.total,
    COALESCE(
      json_agg(
        json_build_object(
          'id_item', pi.id_item,
          'id_pedido', pi.id_pedido,
          'id_producto', pi.id_producto,
          'cantidad', pi.cantidad,
          'precio_unitario', pi.precio_unitario,
          'subtotal', pi.subtotal,
          'titulo', pr.titulo,
          'imagen_url', COALESCE(
            pr.imagen_url,
            (SELECT img.url FROM producto_imagenes img WHERE img.producto_id = pr.id ORDER BY img.orden LIMIT 1)
          )
        )
        ORDER BY pi.id_item
      ) FILTER (WHERE pi.id_item IS NOT NULL),
      '[]'::json
    ) AS articulos
  FROM pedidos pe
  LEFT JOIN pedido_item pi ON pi.id_pedido = pe.id_pedido
  LEFT JOIN productos pr ON pr.id = pi.id_producto
`;

export async function listarPorUsuario(idUsuario) {
  const { rows } = await db.query(
    `${SELECT_PEDIDO}
     WHERE pe.id_usuario = $1
     GROUP BY pe.id_pedido
     ORDER BY pe.fecha_pedido DESC NULLS LAST, pe.id_pedido DESC`,
    [idUsuario]
  );
  return rows;
}

/** Devuelve el pedido solo si pertenece al usuario; si no, `null`. */
export async function getById(idPedido, idUsuario, client = db) {
  const { rows } = await client.query(
    `${SELECT_PEDIDO}
     WHERE pe.id_pedido = $1 AND pe.id_usuario = $2
     GROUP BY pe.id_pedido`,
    [idPedido, idUsuario]
  );
  return rows[0] ?? null;
}

/**
 * Crea un pedido en estado "pendiente" a partir de `items` ([{ id_producto, cantidad }], sin repetidos).
 * Los precios se leen de la base de datos, nunca del cliente, y el stock se descuenta en la misma
 * transacción. Lanza PedidoError 404 si algún producto no existe y 409 si no hay stock suficiente.
 */
export async function crear(idUsuario, items) {
  const ids = items.map((i) => i.id_producto);
  const cantidades = items.map((i) => i.cantidad);

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Bloquea las filas (en orden de id para evitar deadlocks) hasta terminar el pedido.
    const { rows: productos } = await client.query(
      `SELECT p.id, p.titulo, p.stock
       FROM productos p
       WHERE p.id = ANY($1::bigint[]) AND p.activo = TRUE
       ORDER BY p.id
       FOR UPDATE`,
      [ids]
    );

    const porId = new Map(productos.map((p) => [String(p.id), p]));
    const inexistentes = ids.filter((id) => !porId.has(String(id)));
    if (inexistentes.length) {
      throw new PedidoError(404, 'Uno o más productos no existen', { productos: inexistentes });
    }

    const sinStock = items
      .filter((i) => porId.get(String(i.id_producto)).stock < i.cantidad)
      .map((i) => {
        const p = porId.get(String(i.id_producto));
        return { id_producto: i.id_producto, titulo: p.titulo, disponible: p.stock, solicitado: i.cantidad };
      });
    if (sinStock.length) {
      throw new PedidoError(409, 'Stock insuficiente para uno o más productos', { productos: sinStock });
    }

    const {
      rows: [{ id_pedido: idPedido }],
    } = await client.query(
      `INSERT INTO pedidos (id_usuario, estado, total) VALUES ($1, 'pendiente', 0) RETURNING id_pedido`,
      [idUsuario]
    );

    await client.query(
      `INSERT INTO pedido_item (id_pedido, id_producto, cantidad, precio_unitario, subtotal)
       SELECT $1, p.id, x.cantidad, ${PRECIO_FINAL}, (${PRECIO_FINAL}) * x.cantidad
       FROM unnest($2::bigint[], $3::int[]) AS x(id_producto, cantidad)
       JOIN productos p ON p.id = x.id_producto`,
      [idPedido, ids, cantidades]
    );

    await client.query(
      `UPDATE productos p
       SET stock = p.stock - x.cantidad
       FROM unnest($1::bigint[], $2::int[]) AS x(id_producto, cantidad)
       WHERE p.id = x.id_producto`,
      [ids, cantidades]
    );

    const {
      rows: [{ subtotal: subtotalRaw } = { subtotal: 0 }],
    } = await client.query(
      'SELECT COALESCE(SUM(subtotal), 0) AS subtotal FROM pedido_item WHERE id_pedido = $1',
      [idPedido]
    );
    const subtotal = redondearMoneda(Number(subtotalRaw));
    const total = redondearMoneda(subtotal + calcularEnvio(subtotal));

    await client.query('UPDATE pedidos SET total = $1 WHERE id_pedido = $2', [total, idPedido]);

    // Vacía el carrito del usuario en la misma transacción para evitar pedidos duplicados.
    await client.query(
      `DELETE FROM cart_items ci
       USING carts c
       WHERE ci.cart_id = c.id AND c.user_id = $1`,
      [idUsuario]
    );

    const pedido = await getById(idPedido, idUsuario, client);
    await client.query('COMMIT');
    return pedido;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
