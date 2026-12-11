import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_A_EXTENSION = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function detectarMimePorFirma(buffer) {
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 4 && buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return 'image/gif';
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export function decodificarImagenBase64({ dataUrl, data, mimeType }) {
  let tipo = mimeType;
  let base64 = data;

  if (typeof dataUrl === 'string' && dataUrl.trim()) {
    const match = /^data:([a-z0-9/+.-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl.trim());
    if (!match) {
      throw httpError(400, 'Formato de imagen inválido. Envíe una imagen codificada en base64');
    }
    tipo = match[1].toLowerCase();
    base64 = match[2];
  }

  if (!tipo || !MIME_A_EXTENSION[tipo]) {
    throw httpError(400, 'Tipo de imagen no permitido. Use JPG, PNG, WEBP o GIF');
  }

  if (typeof base64 !== 'string' || !base64.trim()) {
    throw httpError(400, 'Contenido de imagen requerido');
  }

  const buffer = Buffer.from(base64.replace(/\s+/g, ''), 'base64');
  if (buffer.length === 0) {
    throw httpError(400, 'El archivo de imagen está vacío');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw httpError(413, 'La imagen supera el tamaño máximo permitido de 5 MB');
  }

  const mimeReal = detectarMimePorFirma(buffer);
  if (!mimeReal || mimeReal !== tipo) {
    throw httpError(400, 'El contenido del archivo no corresponde a una imagen válida');
  }

  return {
    buffer,
    mimeType: mimeReal,
    ext: MIME_A_EXTENSION[mimeReal],
  };
}

export async function guardarImagen({ dataUrl, data, mimeType, baseUrl = '' }) {
  const { buffer, mimeType: mimeValidado, ext } = decodificarImagenBase64({ dataUrl, data, mimeType });
  const nombreArchivo = `${crypto.randomUUID()}.${ext}`;

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;

  if (supabaseUrl && supabaseKey && bucket) {
    const supabase = createClient(supabaseUrl, supabaseKey);
    const ruta = `admin/${nombreArchivo}`;
    const { error } = await supabase.storage.from(bucket).upload(ruta, buffer, {
      contentType: mimeValidado,
      upsert: false,
    });
    if (error) {
      throw httpError(502, `No se pudo subir la imagen a Storage: ${error.message}`);
    }
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(ruta);
    return { url: publicData.publicUrl, storage: 'supabase' };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, nombreArchivo), buffer);
  const url = baseUrl ? `${baseUrl}/uploads/${nombreArchivo}` : `/uploads/${nombreArchivo}`;
  return { url, storage: 'local' };
}
