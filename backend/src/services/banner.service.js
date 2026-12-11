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

export async function getAllAdmin() {
  const { rows } = await db.query(
    `SELECT id, imagen, titulo, enlace, orden, activo
     FROM banners
     ORDER BY orden ASC, id ASC`
  );
  return rows;
}

export async function create({ imagen, titulo, enlace = null, orden = 0, activo = true }) {
  const { rows } = await db.query(
    `INSERT INTO banners (imagen, titulo, enlace, orden, activo)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, imagen, titulo, enlace, orden, activo`,
    [imagen, titulo, enlace, orden, activo]
  );
  return rows[0];
}

export async function update(id, campos) {
  const { rows: existentes } = await db.query(
    'SELECT id, imagen, titulo, enlace, orden, activo FROM banners WHERE id = $1 LIMIT 1',
    [id]
  );
  const actual = existentes[0];
  if (!actual) return null;

  const { rows } = await db.query(
    `UPDATE banners
     SET imagen = $1,
         titulo = $2,
         enlace = $3,
         orden = $4,
         activo = $5
     WHERE id = $6
     RETURNING id, imagen, titulo, enlace, orden, activo`,
    [
      campos.imagen !== undefined ? campos.imagen : actual.imagen,
      campos.titulo !== undefined ? campos.titulo : actual.titulo,
      campos.enlace !== undefined ? campos.enlace : actual.enlace,
      campos.orden !== undefined ? campos.orden : actual.orden,
      campos.activo !== undefined ? campos.activo : actual.activo,
      id,
    ]
  );
  return rows[0] ?? null;
}

export async function remove(id) {
  const { rows } = await db.query(
    'DELETE FROM banners WHERE id = $1 RETURNING id, titulo',
    [id]
  );
  return rows[0] ?? null;
}
