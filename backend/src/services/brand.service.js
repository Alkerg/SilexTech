import db from '../config/db.js';

export async function getAll() {
  const { rows } = await db.query('SELECT id_marca, nombre FROM marcas ORDER BY nombre ASC');
  return rows;
}
