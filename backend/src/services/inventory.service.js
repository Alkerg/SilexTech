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

/**
 * Consulta la disponibilidad de varios productos a la vez en una sola query.
 * Acepta ítems con `{ product_id, quantity }` o `{ id_producto, cantidad }`.
 */
export async function consultarDisponibilidad(items, client = db) {
  if (!Array.isArray(items) || items.length === 0) {
    return { disponible: true, items: [], faltantes: [], inexistentes: [] };
  }

  const normalizados = items.map((item) => ({
    product_id: String(item.product_id ?? item.id_producto),
    solicitado: Number(item.quantity ?? item.cantidad ?? 1),
  }));
  const ids = [...new Set(normalizados.map((i) => i.product_id))];

  const { rows } = await client.query(
    'SELECT id, titulo, stock FROM productos WHERE id = ANY($1::bigint[]) ORDER BY id',
    [ids]
  );
  const porId = new Map(rows.map((p) => [String(p.id), p]));

  const inexistentes = [];
  const faltantes = [];
  const detalle = normalizados.map(({ product_id, solicitado }) => {
    const prod = porId.get(product_id);
    if (!prod) {
      inexistentes.push(Number(product_id));
      return { product_id: Number(product_id), titulo: null, solicitado, stock_disponible: 0, disponible: false };
    }
    const stock = Number(prod.stock);
    const alcanza = stock >= solicitado;
    if (!alcanza) {
      faltantes.push({ product_id: Number(product_id), titulo: prod.titulo, solicitado, stock_disponible: stock });
    }
    return { product_id: Number(product_id), titulo: prod.titulo, solicitado, stock_disponible: stock, disponible: alcanza };
  });

  return {
    disponible: inexistentes.length === 0 && faltantes.length === 0,
    items: detalle,
    faltantes,
    inexistentes,
  };
}
