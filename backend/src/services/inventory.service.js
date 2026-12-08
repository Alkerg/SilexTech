import db from '../config/db.js';

export class InventoryError extends Error {
  constructor(status, message, detalles) {
    super(message);
    this.name = 'InventoryError';
    this.status = status;
    this.detalles = detalles;
  }
}

/**
 * Valida que el producto exista y tenga stock suficiente para `cantidadSolicitada`.
 * Lanza InventoryError 404 si el producto no existe y 409 con `stock_disponible` si no alcanza.
 */
export async function validarStock(productId, cantidadSolicitada, client = db) {
  const { rows } = await client.query('SELECT id, stock FROM productos WHERE id = $1', [productId]);
  if (rows.length === 0) {
    throw new InventoryError(404, 'Producto no encontrado');
  }

  const stock = Number(rows[0].stock);
  if (cantidadSolicitada > stock) {
    throw new InventoryError(409, 'Stock insuficiente para el producto solicitado', {
      stock_disponible: stock,
    });
  }

  return stock;
}
