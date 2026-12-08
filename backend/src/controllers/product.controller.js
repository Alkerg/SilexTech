import * as productService from '../services/product.service.js';

const ENTERO_POSITIVO = /^[1-9]\d*$/;
const PRECIO = /^\d{1,8}(\.\d{1,2})?$/;
const LARGO_MAXIMO_Q = 100;
const LIMITE_POR_DEFECTO = 12;
const LIMITE_MAXIMO = 48;
const MARCAS_MAXIMAS = 50;

export async function list(req, res, next) {
  try {
    const { page, limit } = req.query;
    if (page === undefined && limit === undefined) {
      return res.json(await productService.getAll());
    }

    let pagina = 1;
    let limite = LIMITE_POR_DEFECTO;

    if (page !== undefined && page !== '') {
      if (typeof page !== 'string' || !ENTERO_POSITIVO.test(page) || page.length > 6) {
        return res.status(400).json({ error: 'El parámetro "page" no es válido' });
      }
      pagina = Number(page);
    }

    if (limit !== undefined && limit !== '') {
      if (typeof limit !== 'string' || !ENTERO_POSITIVO.test(limit) || Number(limit) > LIMITE_MAXIMO) {
        return res.status(400).json({
          error: `El parámetro "limit" debe ser un entero entre 1 y ${LIMITE_MAXIMO}`,
        });
      }
      limite = Number(limit);
    }

    res.json(await productService.getPaginated({ page: pagina, limit: limite }));
  } catch (error) {
    next(error);
  }
}


function validarBusqueda(query) {
  const filtros = { orden: 'relevancia', pagina: 1, limite: LIMITE_POR_DEFECTO };

  for (const [clave, valor] of Object.entries(query)) {
    if (typeof valor !== 'string') {
      return { error: `El parámetro "${clave}" debe enviarse una sola vez` };
    }
  }

  const { q, categoria, subcategoria, marcas, precio_min, precio_max, orden, pagina, limite } = query;

  if (q !== undefined) {
    const texto = q.trim();
    if (texto.length > LARGO_MAXIMO_Q) {
      return { error: `La búsqueda no puede superar los ${LARGO_MAXIMO_Q} caracteres` };
    }
    if (texto) filtros.q = texto;
  }

  for (const [clave, valor] of [
    ['categoria', categoria],
    ['subcategoria', subcategoria],
  ]) {
    if (valor === undefined || valor === '') continue;
    if (!ENTERO_POSITIVO.test(valor)) return { error: `El parámetro "${clave}" no es válido` };
    filtros[clave] = valor;
  }

  if (marcas !== undefined && marcas !== '') {
    const ids = marcas.split(',');
    if (ids.length > MARCAS_MAXIMAS || !ids.every((id) => ENTERO_POSITIVO.test(id))) {
      return { error: 'El parámetro "marcas" debe ser una lista de ids separados por comas' };
    }
    filtros.marcas = [...new Set(ids)];
  }

  for (const [clave, campo, valor] of [
    ['precio_min', 'precioMin', precio_min],
    ['precio_max', 'precioMax', precio_max],
  ]) {
    if (valor === undefined || valor === '') continue;
    if (!PRECIO.test(valor)) return { error: `El parámetro "${clave}" no es un precio válido` };
    filtros[campo] = valor;
  }

  if (orden !== undefined && orden !== '') {
    if (!productService.ORDENES.includes(orden)) {
      return { error: `El parámetro "orden" debe ser uno de: ${productService.ORDENES.join(', ')}` };
    }
    filtros.orden = orden;
  }

  if (pagina !== undefined && pagina !== '') {
    if (!ENTERO_POSITIVO.test(pagina) || pagina.length > 6) {
      return { error: 'El parámetro "pagina" no es válido' };
    }
    filtros.pagina = Number(pagina);
  }

  if (limite !== undefined && limite !== '') {
    if (!ENTERO_POSITIVO.test(limite) || Number(limite) > LIMITE_MAXIMO) {
      return { error: `El parámetro "limite" debe ser un entero entre 1 y ${LIMITE_MAXIMO}` };
    }
    filtros.limite = Number(limite);
  }

  return { data: filtros };
}

export async function offers(req, res, next) {
  try {
    res.json(await productService.getOffers());
  } catch (error) {
    next(error);
  }
}

export async function search(req, res, next) {
  try {
    const { data, error } = validarBusqueda(req.query);
    if (error) {
      return res.status(400).json({ error });
    }
    res.json(await productService.buscar(data));
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }

    const producto = await productService.getById(id);
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    res.json(producto);
  } catch (error) {
    next(error);
  }
}
