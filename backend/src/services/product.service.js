import db from "../config/db.js";

export async function getAll() {
  const query = `
    SELECT
      p.*,
      c.nombre AS categoria_nombre
    FROM productos p
    LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
  `;
  const { rows } = await db.query(query);
  return rows;
}
