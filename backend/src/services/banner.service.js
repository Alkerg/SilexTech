import db from '../config/db.js';

export async function getActivos() {
  const { rows } = await db.query(
    `SELECT id, imagen, titulo, enlace, orden, activo
     FROM banners
     WHERE activo = TRUE
     ORDER BY orden ASC, id ASC`
  );
  return rows;
}
