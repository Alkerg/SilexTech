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
  const { rows } = await client.query(
    'SELECT id, stock FROM productos WHERE id = $1 AND activo = TRUE',
    [productId]
  );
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
    'SELECT id, titulo, stock FROM productos WHERE id = ANY($1::bigint[]) AND activo = TRUE ORDER BY id',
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

/**
 * Descuenta stock de uno o varios productos dentro de una transacción usando
 * `UPDATE productos SET stock = stock - $2 WHERE id = $1 AND stock >= $2`.
 * Si se recibe `client`, participa en la transacción del caller; si no, abre una propia.
 */
export async function descontarStock(items, client) {
  if (!Array.isArray(items) || items.length === 0) {
    return [];
  }

  // Agrupa repetidos y ordena por id para evitar deadlocks en transacciones concurrentes.
  const porId = new Map();
  for (const item of items) {
    const id = String(item.product_id ?? item.id_producto);
    const cantidad = Number(item.quantity ?? item.cantidad ?? 1);
    porId.set(id, (porId.get(id) ?? 0) + cantidad);
  }
  const ordenados = [...porId.entries()].sort(([a], [b]) => Number(a) - Number(b));

  const transaccionPropia = !client;
  const conn = client ?? (await db.pool.connect());

  try {
    if (transaccionPropia) await conn.query('BEGIN');

    const actualizados = [];
    for (const [id, cantidad] of ordenados) {
      const { rows } = await conn.query(
        `UPDATE productos
         SET stock = stock - $2
         WHERE id = $1 AND stock >= $2 AND activo = TRUE
         RETURNING id, titulo, stock`,
        [id, cantidad]
      );

      if (rows.length === 0) {
        const { rows: existe } = await conn.query(
          'SELECT id, titulo, stock FROM productos WHERE id = $1 AND activo = TRUE',
          [id]
        );
        if (existe.length === 0) {
          throw new InventoryError(404, 'Producto no encontrado', { id_producto: Number(id) });
        }
        throw new InventoryError(409, 'Stock insuficiente para el producto solicitado', {
          id_producto: Number(id),
          titulo: existe[0].titulo,
          disponible: Number(existe[0].stock),
          solicitado: cantidad,
        });
      }

      actualizados.push({
        id: Number(rows[0].id),
        titulo: rows[0].titulo,
        stock: Number(rows[0].stock),
      });
    }

    if (transaccionPropia) await conn.query('COMMIT');
    return actualizados;
  } catch (error) {
    if (transaccionPropia) await conn.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    if (transaccionPropia) conn.release();
  }
}

const MAX_CANTIDAD_REPOSICION = 1_000_000;

/**
 * Suma `cantidad` unidades al stock de un producto.
 * Lanza InventoryError 400 si los parámetros son inválidos y 404 si el producto no existe.
 */
export async function reponerStock(productId, cantidad, client = db) {
  const id = Number(productId);
  const unidades = Number(cantidad);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new InventoryError(400, 'El id del producto debe ser un entero positivo');
  }
  if (!Number.isSafeInteger(unidades) || unidades <= 0 || unidades > MAX_CANTIDAD_REPOSICION) {
    throw new InventoryError(
      400,
      `La cantidad a reponer debe ser un entero entre 1 y ${MAX_CANTIDAD_REPOSICION}`
    );
  }

  let rows;
  try {
    ({ rows } = await client.query(
      `UPDATE productos
       SET stock = stock + $2
       WHERE id = $1
       RETURNING id, titulo, stock`,
      [id, unidades]
    ));
  } catch (error) {
    if (error.code === '22003') {
      throw new InventoryError(400, 'El stock resultante supera el límite permitido');
    }
    throw error;
  }
  if (rows.length === 0) {
    throw new InventoryError(404, 'Producto no encontrado');
  }

  return {
    id: Number(rows[0].id),
    titulo: rows[0].titulo,
    stock: Number(rows[0].stock),
  };
}
