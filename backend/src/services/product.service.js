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
  const { rows } = await db.query(`${SELECT_PRODUCTO} WHERE p.activo = TRUE ORDER BY p.id ASC`);
  return rows;
}

export async function getAllAdmin() {
  const { rows } = await db.query(`${SELECT_PRODUCTO} ORDER BY p.activo DESC, p.id DESC`);
  return rows;
}

export async function getPaginated({ page, limit }) {
  const {
    rows: [{ total }],
  } = await db.query('SELECT COUNT(*)::int AS total FROM productos WHERE activo = TRUE');

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paginaActual = Math.min(page, totalPages);
  const offset = (paginaActual - 1) * limit;

  const { rows: items } = await db.query(
    `${SELECT_PRODUCTO} WHERE p.activo = TRUE ORDER BY p.id ASC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );

  return { items, total, page: paginaActual, limit, totalPages };
}

export async function getOffers() {
  const { rows } = await db.query(
    `${SELECT_PRODUCTO}
     WHERE p.activo = TRUE
       AND p.en_oferta = TRUE
       AND p.precio_oferta IS NOT NULL
       AND p.precio_oferta < p.precio
     ORDER BY (p.precio - p.precio_oferta) / p.precio DESC, p.id ASC`
  );
  return rows;
}

export async function getById(id, { incluirInactivos = false } = {}) {
  const filtroActivo = incluirInactivos ? '' : ' AND p.activo = TRUE';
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
     WHERE p.id = $1${filtroActivo}`,
    [id]
  );
  return rows[0] ?? null;
}

export async function create(data) {
  const { rows } = await db.query(
    `INSERT INTO productos (
       titulo,
       descripcion,
       precio,
       imagen_url,
       en_oferta,
       precio_oferta,
       en_carrusel,
       orden_carrusel,
       id_categoria,
       id_subcategoria,
       marca_id,
       stock,
       activo
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, TRUE)
     RETURNING id`,
    [
      data.titulo,
      data.descripcion ?? null,
      data.precio,
      data.imagen_url ?? null,
      Boolean(data.en_oferta),
      data.en_oferta ? data.precio_oferta : null,
      Boolean(data.en_oferta && data.en_carrusel),
      data.orden_carrusel ?? 0,
      data.id_categoria ?? null,
      data.id_subcategoria ?? null,
      data.marca_id ?? null,
      data.stock ?? 0,
    ]
  );

  return getById(rows[0].id, { incluirInactivos: true });
}

export async function update(id, data) {
  const actual = await getById(id, { incluirInactivos: true });
  if (!actual) return null;

  const precioFinal = data.precio !== undefined ? data.precio : Number(actual.precio);
  const enOfertaFinal = data.en_oferta !== undefined ? Boolean(data.en_oferta) : Boolean(actual.en_oferta);
  const precioOfertaFinal =
    data.precio_oferta !== undefined
      ? data.precio_oferta
      : actual.precio_oferta === null
        ? null
        : Number(actual.precio_oferta);

  if (enOfertaFinal) {
    if (precioOfertaFinal === null || precioOfertaFinal >= precioFinal) {
      const err = new Error('El precio de oferta debe ser menor al precio regular');
      err.statusCode = 400;
      throw err;
    }
  }

  const activoFinal = data.activo !== undefined ? Boolean(data.activo) : Boolean(actual.activo ?? true);
  const enCarruselFinal =
    activoFinal && enOfertaFinal
      ? data.en_carrusel !== undefined
        ? Boolean(data.en_carrusel)
        : Boolean(actual.en_carrusel)
      : false;

  const campos = {
    titulo: data.titulo !== undefined ? data.titulo : actual.titulo,
    descripcion: data.descripcion !== undefined ? data.descripcion : actual.descripcion,
    precio: precioFinal,
    imagen_url: data.imagen_url !== undefined ? data.imagen_url : actual.imagen_url,
    en_oferta: enOfertaFinal,
    precio_oferta: enOfertaFinal ? precioOfertaFinal : null,
    en_carrusel: enCarruselFinal,
    orden_carrusel: data.orden_carrusel !== undefined ? data.orden_carrusel : (actual.orden_carrusel ?? 0),
    id_categoria: data.id_categoria !== undefined ? data.id_categoria : actual.id_categoria,
    id_subcategoria: data.id_subcategoria !== undefined ? data.id_subcategoria : actual.id_subcategoria,
    marca_id: data.marca_id !== undefined ? data.marca_id : actual.marca_id,
    stock: data.stock !== undefined ? data.stock : Number(actual.stock ?? 0),
    activo: activoFinal,
  };

  await db.query(
    `UPDATE productos
     SET titulo = $1,
         descripcion = $2,
         precio = $3,
         imagen_url = $4,
         en_oferta = $5,
         precio_oferta = $6,
         en_carrusel = $7,
         orden_carrusel = $8,
         id_categoria = $9,
         id_subcategoria = $10,
         marca_id = $11,
         stock = $12,
         activo = $13
     WHERE id = $14`,
    [
      campos.titulo,
      campos.descripcion,
      campos.precio,
      campos.imagen_url,
      campos.en_oferta,
      campos.precio_oferta,
      campos.en_carrusel,
      campos.orden_carrusel,
      campos.id_categoria,
      campos.id_subcategoria,
      campos.marca_id,
      campos.stock,
      campos.activo,
      id,
    ]
  );

  return getById(id, { incluirInactivos: true });
}

export async function setStock(id, stock) {
  const { rows } = await db.query(
    `UPDATE productos
     SET stock = $2
     WHERE id = $1
     RETURNING id, titulo, stock`,
    [id, stock]
  );
  if (rows.length === 0) return null;
  return {
    id: Number(rows[0].id),
    titulo: rows[0].titulo,
    stock: Number(rows[0].stock),
  };
}

export async function remove(id) {
  const { rows } = await db.query(
    `UPDATE productos
     SET activo = FALSE, en_carrusel = FALSE
     WHERE id = $1
     RETURNING id, titulo, activo`,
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
  const condiciones = ['p.activo = TRUE'];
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
