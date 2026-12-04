import db from '../config/db.js';

const SELECT_PRODUCTO = `
  SELECT
    p.*,
    c.nombre AS categoria_nombre,
    m.nombre AS marca_nombre
  FROM productos p
  LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
  LEFT JOIN marcas m ON p.marca_id = m.id_marca
`;

export async function getAll() {
  const { rows } = await db.query(SELECT_PRODUCTO);
  return rows;
}

export async function getById(id) {
  const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.id = $1`, [id]);
  return rows[0] ?? null;
}
