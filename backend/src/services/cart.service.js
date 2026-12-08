import db from '../config/db.js';
import { calcularEnvio, shippingConfig } from '../config/env.js';
import { PRECIO_FINAL } from './product.service.js';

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

export async function obtenerPorUsuario(userId) {
  const { rows } = await db.query(SELECT_ITEMS_CARRITO, [userId]);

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
