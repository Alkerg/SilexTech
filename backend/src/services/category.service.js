import db from '../config/db.js';

export async function getAll() {
  const query = `
        SELECT
          c.id_categoria,
          c.nombre,
          c.descripcion,
          c.icono,
          COALESCE(
            json_agg(
              json_build_object(
                'id_subcategoria', s.id_subcategoria,
                'nombre', s.nombre
              ) ORDER BY s.id_subcategoria
            ) FILTER (WHERE s.id_subcategoria IS NOT NULL),
            '[]'
          ) AS subcategorias
        FROM categorias c
        LEFT JOIN subcategorias s ON c.id_categoria = s.id_categoria
        GROUP BY c.id_categoria, c.nombre, c.descripcion, c.icono
        ORDER BY c.id_categoria;
      `;
  const { rows } = await db.query(query);
  return rows;
}
