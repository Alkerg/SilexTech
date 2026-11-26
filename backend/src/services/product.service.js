import db from '../config/db.js';

export async function getAll() {
  const query = `
    SELECT
      p.*,
      c.nombre AS categoria_nombre,
      m.nombre AS marca_nombre
    FROM productos p
    LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
    LEFT JOIN marcas m ON p.marca_id = m.id_marca
  `;
  const { rows } = await db.query(query);
  return rows;
}
