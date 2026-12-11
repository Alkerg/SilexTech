import db from '../config/db.js';

const FROM_PRODUCTOS = `
  FROM productos p
  LEFT JOIN categorias c ON p.id_categoria = c.id_categoria
  LEFT JOIN marcas m ON p.marca_id = m.id_marca
`;

const SELECT_PRODUCTO = `
  SELECT
    p.*,
    c.nombre AS categoria_nombre,
    m.nombre AS marca_nombre
  ${FROM_PRODUCTOS}
`;

export const PRECIO_FINAL = `
  CASE
    WHEN p.en_oferta AND p.precio_oferta IS NOT NULL AND p.precio_oferta < p.precio
    THEN p.precio_oferta
    ELSE p.precio
  END
`;

export const ORDENES = ['relevancia', 'precio_asc', 'precio_desc'];

export async function getAll() {
  const { rows } = await db.query(SELECT_PRODUCTO);
  return rows;
}

export async function getPaginated({ page, limit }) {
  const {
    rows: [{ total }],
  } = await db.query('SELECT COUNT(*)::int AS total FROM productos');

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paginaActual = Math.min(page, totalPages);
  const offset = (paginaActual - 1) * limit;

  const { rows: items } = await db.query(
    `${SELECT_PRODUCTO} ORDER BY p.id ASC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return { items, total, page: paginaActual, limit, totalPages };
}

export async function getOffers() {
  const { rows } = await db.query(
    `${SELECT_PRODUCTO}
     WHERE p.en_oferta = TRUE
       AND p.precio_oferta IS NOT NULL
       AND p.precio_oferta < p.precio
     ORDER BY (p.precio - p.precio_oferta) / p.precio DESC, p.id ASC`
  );
  return rows;
}

export async function getById(id) {
  const { rows } = await db.query(
    `SELECT
       p.*,
       c.nombre AS categoria_nombre,
       m.nombre AS marca_nombre,
       COALESCE(
         (SELECT json_agg(json_build_object('id', img.id, 'url', img.url, 'orden', img.orden) ORDER BY img.orden, img.id)
          FROM producto_imagenes img
          WHERE img.producto_id = p.id),
         '[]'::json
       ) AS imagenes,
       COALESCE(
         (SELECT json_agg(json_build_object('id', car.id, 'nombre', car.nombre, 'valor', car.valor) ORDER BY car.id)
          FROM producto_caracteristicas car
          WHERE car.producto_id = p.id),
         '[]'::json
       ) AS caracteristicas
     ${FROM_PRODUCTOS}
     WHERE p.id = $1`,
    [id]
  );
  return rows[0] ?? null;
}

function escaparLike(texto) {
  return texto.replace(/[\\%_]/g, '\\$&');
}

function coincide(columna, patron) {
  return `extensions.unaccent(${columna}) ILIKE extensions.unaccent(${patron})`;
}


function construirWhere(filtros, { omitir = [] } = {}) {
  const condiciones = [];
  const params = [];
  const param = (valor) => {
    params.push(valor);
    return `$${params.length}`;
  };
  let patronTexto = null;

  if (filtros.q) {
    patronTexto = param(`%${escaparLike(filtros.q)}%`);
    condiciones.push(
      `(${coincide('p.titulo', patronTexto)} OR ${coincide('p.descripcion', patronTexto)}
        OR ${coincide('m.nombre', patronTexto)} OR ${coincide('c.nombre', patronTexto)})`
    );
  }
  if (!omitir.includes('categoria')) {
    if (filtros.categoria) condiciones.push(`p.id_categoria = ${param(filtros.categoria)}`);
    if (filtros.subcategoria) condiciones.push(`p.id_subcategoria = ${param(filtros.subcategoria)}`);
  }
  if (!omitir.includes('marcas') && filtros.marcas?.length) {
    condiciones.push(`p.marca_id = ANY(${param(filtros.marcas)}::bigint[])`);
  }
  if (!omitir.includes('precio')) {
    if (filtros.precioMin != null) condiciones.push(`${PRECIO_FINAL} >= ${param(filtros.precioMin)}`);
    if (filtros.precioMax != null) condiciones.push(`${PRECIO_FINAL} <= ${param(filtros.precioMax)}`);
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    params,
    patronTexto,
  };
}

function ordenarPor(orden, patronTexto) {
  if (orden === 'precio_asc') return `${PRECIO_FINAL} ASC, p.id ASC`;
  if (orden === 'precio_desc') return `${PRECIO_FINAL} DESC, p.id ASC`;
  return patronTexto ? `(${coincide('p.titulo', patronTexto)}) DESC, p.id ASC` : 'p.id ASC';
}

export async function buscar(filtros) {
  const { orden = 'relevancia', limite } = filtros;

  const completo = construirWhere(filtros);
  const soloTexto = construirWhere(filtros, { omitir: ['categoria', 'marcas', 'precio'] });
  const sinMarcaNiPrecio = construirWhere(filtros, { omitir: ['marcas', 'precio'] });

  const [conteo, categorias, marcas] = await Promise.all([
    db.query(`SELECT COUNT(*)::int AS total ${FROM_PRODUCTOS} ${completo.where}`, completo.params),
    db.query(
      `SELECT p.id_categoria, c.nombre, COUNT(*)::int AS count
       ${FROM_PRODUCTOS} ${soloTexto.where}
       GROUP BY p.id_categoria, c.nombre
       ORDER BY p.id_categoria`,
      soloTexto.params
    ),
    db.query(
      `SELECT m.id_marca, m.nombre, COUNT(*)::int AS count
       ${FROM_PRODUCTOS} ${sinMarcaNiPrecio.where}
       GROUP BY m.id_marca, m.nombre
       ORDER BY m.nombre`,
      sinMarcaNiPrecio.params
    ),
  ]);

  const total = conteo.rows[0]?.total ?? 0;
  const totalPaginas = Math.max(1, Math.ceil(total / limite));
  const pagina = Math.min(filtros.pagina ?? 1, totalPaginas);

  const params = [...completo.params, limite, (pagina - 1) * limite];
  const { rows: items } = await db.query(
    `${SELECT_PRODUCTO} ${completo.where}
     ORDER BY ${ordenarPor(orden, completo.patronTexto)}
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  return {
    items,
    total,
    pagina,
    limite,
    totalPaginas,
    facetas: {
      categorias: categorias.rows.filter((r) => r.id_categoria !== null),
      marcas: marcas.rows.filter((r) => r.id_marca !== null),
    },
  };
}
