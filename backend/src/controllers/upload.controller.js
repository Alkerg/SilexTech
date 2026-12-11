import * as uploadService from '../services/upload.service.js';

export async function uploadImage(req, res, next) {
  try {
    const { dataUrl, data, mimeType } = req.body ?? {};
    const host = req.get('host');
    const baseUrl = host ? `${req.protocol}://${host}` : '';
    const resultado = await uploadService.guardarImagen({ dataUrl, data, mimeType, baseUrl });
    res.status(201).json(resultado);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    next(error);
  }
}
