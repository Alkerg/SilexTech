import * as bannerService from '../services/banner.service.js';

const ENTERO_POSITIVO = /^[1-9]\d*$/;

function esUrlValida(url, { permitirRutaRelativa = false } = {}) {
  if (typeof url !== 'string' || !url.trim() || url.length > 2048) return false;
  const trimmed = url.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (/^\/uploads\/[^\s]+$/i.test(trimmed)) return true;
  if (permitirRutaRelativa && /^\/(?![/\\])[^\s]*$/.test(trimmed)) return true;
  return false;
}

function validarBanner(body, { esCreacion = false } = {}) {
  if (!body || typeof body !== 'object') {
    return { error: 'Cuerpo de la solicitud inválido' };
  }

  const data = {};

  if (esCreacion || body.titulo !== undefined) {
    if (typeof body.titulo !== 'string' || body.titulo.trim().length < 2 || body.titulo.trim().length > 160) {
      return { error: 'El título del banner debe tener entre 2 y 160 caracteres' };
    }
    data.titulo = body.titulo.trim();
  }

  if (esCreacion || body.imagen !== undefined) {
    if (!esUrlValida(body.imagen)) {
      return { error: 'La imagen del banner debe ser una URL válida (http://, https:// o /uploads/)' };
    }
    data.imagen = body.imagen.trim();
  }

  if (body.enlace !== undefined) {
    if (body.enlace === null || body.enlace === '') {
      data.enlace = null;
    } else if (!esUrlValida(body.enlace, { permitirRutaRelativa: true })) {
      return { error: 'El enlace debe ser una ruta interna (/...) o una URL http(s)://' };
    } else {
      data.enlace = body.enlace.trim();
    }
  }

  if (body.orden !== undefined) {
    const orden = Number(body.orden);
    if (!Number.isSafeInteger(orden) || orden < 0 || orden > 10_000) {
      return { error: 'El orden debe ser un entero entre 0 y 10000' };
    }
    data.orden = orden;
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
    res.json(await bannerService.getActivos());
  } catch (error) {
    next(error);
  }
}

export async function listAdmin(req, res, next) {
  try {
    res.json(await bannerService.getAllAdmin());
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { data, error } = validarBanner(req.body, { esCreacion: true });
    if (error) return res.status(400).json({ error });
    res.status(201).json(await bannerService.create(data));
  } catch (error) {
    next(error);
  }
}

export async function update(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del banner no es válido' });
    }
    const { data, error } = validarBanner(req.body, { esCreacion: false });
    if (error) return res.status(400).json({ error });
    const actualizado = await bannerService.update(id, data);
    if (!actualizado) return res.status(404).json({ error: 'Banner no encontrado' });
    res.json(actualizado);
  } catch (error) {
    next(error);
  }
}

export async function remove(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del banner no es válido' });
    }
    const eliminado = await bannerService.remove(id);
    if (!eliminado) return res.status(404).json({ error: 'Banner no encontrado' });
    res.json({ message: 'Banner eliminado', banner: eliminado });
  } catch (error) {
    next(error);
  }
}
