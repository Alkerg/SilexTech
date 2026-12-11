import * as inventoryService from '../services/inventory.service.js';
import * as productService from '../services/product.service.js';

const ENTERO_POSITIVO = /^[1-9]\d*$/;
const PRECIO = /^\d{1,8}(\.\d{1,2})?$/;
const LARGO_MAXIMO_Q = 100;
const LIMITE_POR_DEFECTO = 12;
const LIMITE_MAXIMO = 48;
const MARCAS_MAXIMAS = 50;

function esUrlImagenValida(url) {
  if (url === null || url === '') return true;
  if (typeof url !== 'string' || url.length > 2048) return false;
  return /^(https?:\/\/\S+|\/uploads\/[^\s]+)$/i.test(url.trim());
}

const MAX_PRECIO = 99_999_999.99;
const MAX_STOCK = 1_000_000;
const MAX_ORDEN = 10_000;

function parsearEnteroOpcional(valor, { permitirCero = false, max = Number.MAX_SAFE_INTEGER } = {}) {
  if (valor === undefined) return { omitido: true };
  if (valor === null || valor === '') return { valor: null };
  const n = Number(valor);
  const min = permitirCero ? 0 : 1;
  if (!Number.isSafeInteger(n) || n < min || n > max) return { error: true };
  return { valor: n };
}

function parsearNumeroPositivo(valor, { max = MAX_PRECIO } = {}) {
  const n = Number(valor);
  if (valor === '' || valor === null || valor === undefined || !Number.isFinite(n) || n <= 0 || n > max) {
    return null;
  }
  return Math.round(n * 100) / 100;
}

function validarPayloadProducto(body, { esCreacion = false } = {}) {
  if (!body || typeof body !== 'object') {
    return { error: 'Cuerpo de la solicitud inválido' };
  }

  const data = {};

  if (esCreacion || body.titulo !== undefined) {
    if (typeof body.titulo !== 'string' || body.titulo.trim().length < 2 || body.titulo.trim().length > 200) {
      return { error: 'El título debe tener entre 2 y 200 caracteres' };
    }
    data.titulo = body.titulo.trim();
  }

  if (body.descripcion !== undefined) {
    if (body.descripcion !== null && typeof body.descripcion !== 'string') {
      return { error: 'La descripción debe ser texto' };
    }
    data.descripcion = body.descripcion ? body.descripcion.trim() : null;
  }

  if (esCreacion || body.precio !== undefined) {
    const precio = parsearNumeroPositivo(body.precio);
    if (precio === null) {
      return { error: 'El precio debe ser un número mayor a 0' };
    }
    data.precio = precio;
  }

  if (body.imagen_url !== undefined) {
    if (!esUrlImagenValida(body.imagen_url)) {
      return { error: 'La URL de la imagen debe comenzar con http://, https:// o /uploads/' };
    }
    data.imagen_url = body.imagen_url ? body.imagen_url.trim() : null;
  }

  if (body.en_oferta !== undefined) {
    if (typeof body.en_oferta !== 'boolean') {
      return { error: 'El campo "en_oferta" debe ser booleano' };
    }
    data.en_oferta = body.en_oferta;
  }

  if (body.precio_oferta !== undefined) {
    if (body.precio_oferta === null || body.precio_oferta === '') {
      data.precio_oferta = null;
    } else {
      const precioOferta = parsearNumeroPositivo(body.precio_oferta);
      if (precioOferta === null) {
        return { error: 'El precio de oferta debe ser un número mayor a 0' };
      }
      data.precio_oferta = precioOferta;
    }
  }

  if (esCreacion && data.en_oferta) {
    if (data.precio_oferta === undefined || data.precio_oferta === null || data.precio_oferta >= data.precio) {
      return { error: 'El precio de oferta debe ser menor al precio regular' };
    }
  }

  if (body.en_carrusel !== undefined) {
    if (typeof body.en_carrusel !== 'boolean') {
      return { error: 'El campo "en_carrusel" debe ser booleano' };
    }
    data.en_carrusel = body.en_carrusel;
  }

  if (body.orden_carrusel !== undefined) {
    const res = parsearEnteroOpcional(body.orden_carrusel, { permitirCero: true, max: MAX_ORDEN });
    if (res.error || res.valor === null) {
      return { error: `El orden del carrusel debe ser un entero entre 0 y ${MAX_ORDEN}` };
    }
    data.orden_carrusel = res.valor;
  }

  for (const [campo, etiqueta] of [
    ['id_categoria', 'categoría'],
    ['id_subcategoria', 'subcategoría'],
    ['marca_id', 'marca'],
  ]) {
    const res = parsearEnteroOpcional(body[campo]);
    if (res.error) return { error: `El id de ${etiqueta} no es válido` };
    if (!res.omitido) data[campo] = res.valor;
  }

  if (body.stock !== undefined) {
    const res = parsearEnteroOpcional(body.stock, { permitirCero: true, max: MAX_STOCK });
    if (res.error || res.valor === null) {
      return { error: `El stock debe ser un entero entre 0 y ${MAX_STOCK}` };
    }
    data.stock = res.valor;
  }

  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') {
      return { error: 'El campo "activo" debe ser booleano' };
    }
    data.activo = body.activo;
  }

  return { data };
}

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

export async function listAdmin(req, res, next) {
  try {
    res.json(await productService.getAllAdmin());
  } catch (error) {
    next(error);
  }
}

export async function getByIdAdmin(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }
    const producto = await productService.getById(id, { incluirInactivos: true });
    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json(producto);
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { data, error } = validarPayloadProducto(req.body, { esCreacion: true });
    if (error) {
      return res.status(400).json({ error });
    }
    const creado = await productService.create(data);
    res.status(201).json(creado);
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({ error: 'La categoría, subcategoría o marca indicada no existe' });
    }
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }
    const { data, error } = validarPayloadProducto(req.body, { esCreacion: false });
    if (error) {
      return res.status(400).json({ error });
    }
    const actualizado = await productService.update(id, data);
    if (!actualizado) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json(actualizado);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    if (error.code === '23503') {
      return res.status(400).json({ error: 'La categoría, subcategoría o marca indicada no existe' });
    }
    next(error);
  }
}

export async function updateStock(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }

    const { cantidad, stock } = req.body ?? {};
    if (cantidad !== undefined) {
      const resultado = await inventoryService.reponerStock(id, cantidad);
      return res.json(resultado);
    }

    if (stock !== undefined) {
      const nuevoStock = Number(stock);
      if (!Number.isSafeInteger(nuevoStock) || nuevoStock < 0 || nuevoStock > MAX_STOCK) {
        return res.status(400).json({ error: `El stock debe ser un entero entre 0 y ${MAX_STOCK}` });
      }
      const resultado = await productService.setStock(id, nuevoStock);
      if (!resultado) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }
      return res.json(resultado);
    }

    return res.status(400).json({ error: 'Debe enviar "cantidad" para reponer o "stock" para establecer el valor' });
  } catch (error) {
    if (error instanceof inventoryService.InventoryError) {
      return res.status(error.status).json({ error: error.message });
    }
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del producto no es válido' });
    }
    const eliminado = await productService.remove(id);
    if (!eliminado) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    res.json({ message: 'Producto removido del catálogo', producto: eliminado });
  } catch (error) {
    next(error);
  }
}
