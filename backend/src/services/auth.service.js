import { OAuth2Client } from 'google-auth-library';
import db from '../config/db.js';
import { comparePassword, hashPassword, signToken } from '../utils/auth.utils.js';

export const googleClient = new OAuth2Client();
const DUMMY_HASH = await hashPassword('silextech-timing-guard');

function httpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function mapUsuario(row) {
  return {
    id_usuario: Number(row.id_usuario),
    nombre: row.nombre,
    apellido: row.apellido ?? '',
    email: row.email,
    telefono: row.telefono ?? null,
    rol: row.rol,
    fecha_registro: row.fecha_registro,
  };
}

function crearSesion(row) {
  const user = mapUsuario(row);

  const token = signToken({
    id_usuario: user.id_usuario,
    email: user.email,
    rol: user.rol,
  });

  return { user, token };
}

export async function register({ nombre, apellido, email, password, telefono }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.query(
    'SELECT 1 FROM usuarios WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  );
  if (existing.rowCount > 0) {
    throw httpError(409, 'El correo electrónico ya está registrado');
  }

  const passwordHash = await hashPassword(password);

  let rows;
  try {
    ({ rows } = await db.query(
      `INSERT INTO usuarios (nombre, apellido, email, password_hash, telefono)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id_usuario, nombre, apellido, email, telefono, rol, fecha_registro`,
      [nombre, apellido, normalizedEmail, passwordHash, telefono]
    ));
  } catch (error) {
    if (error.code === '23505') {
      throw httpError(409, 'El correo electrónico ya está registrado');
    }
    throw error;
  }

  return crearSesion(rows[0]);
}

export async function login({ email, password }) {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw httpError(401, 'Credenciales inválidas');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { rows } = await db.query(
    `SELECT id_usuario, nombre, apellido, email, password_hash, telefono, rol, fecha_registro
     FROM usuarios
     WHERE LOWER(email) = $1
     LIMIT 1`,
    [normalizedEmail]
  );

  const row = rows[0];
  const hashToCheck = row?.password_hash || DUMMY_HASH;
  const coincide = await comparePassword(password, hashToCheck);

  if (!row || !row.password_hash || !coincide) {
    throw httpError(401, 'Credenciales inválidas');
  }

  return crearSesion(row);
}

export async function getMe(idUsuario) {
  const { rows } = await db.query(
    `SELECT id_usuario, nombre, apellido, email, telefono, rol, fecha_registro
     FROM usuarios
     WHERE id_usuario = $1
     LIMIT 1`,
    [idUsuario]
  );

  if (!rows[0]) {
    throw httpError(404, 'Usuario no encontrado');
  }

  return { user: mapUsuario(rows[0]) };
}

export async function updateMe(idUsuario, { nombre, apellido, email, telefono, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const duplicado = await db.query(
    'SELECT 1 FROM usuarios WHERE LOWER(email) = $1 AND id_usuario <> $2 LIMIT 1',
    [normalizedEmail, idUsuario]
  );
  if (duplicado.rowCount > 0) {
    throw httpError(409, 'El correo electrónico ya está registrado por otro usuario');
  }

  const nuevoHash = password ? await hashPassword(password) : null;

  let rows;
  try {
    ({ rows } = await db.query(
      `UPDATE usuarios
       SET nombre = $1,
           apellido = $2,
           email = $3,
           telefono = $4,
           password_hash = COALESCE($5, password_hash)
       WHERE id_usuario = $6
       RETURNING id_usuario, nombre, apellido, email, telefono, rol, fecha_registro`,
      [nombre, apellido, normalizedEmail, telefono, nuevoHash, idUsuario]
    ));
  } catch (error) {
    if (error.code === '23505') {
      throw httpError(409, 'El correo electrónico ya está registrado por otro usuario');
    }
    throw error;
  }

  if (!rows[0]) {
    throw httpError(404, 'Usuario no encontrado');
  }

  return crearSesion(rows[0]);
}

async function buscarUsuarioGoogle(googleId, normalizedEmail) {
  const { rows } = await db.query(
    `SELECT id_usuario, nombre, apellido, email, telefono, rol, fecha_registro, google_id
     FROM usuarios
     WHERE google_id = $1 OR LOWER(email) = $2
     ORDER BY CASE WHEN google_id = $1 THEN 0 ELSE 1 END
     LIMIT 1`,
    [googleId, normalizedEmail]
  );
  return rows[0] ?? null;
}

async function obtenerOCrearUsuarioGoogle(payload) {
  const googleId = payload.sub;
  const normalizedEmail = payload.email.trim().toLowerCase();
  const nombre =
    payload.given_name?.trim() ||
    payload.name?.trim() ||
    normalizedEmail.split('@')[0];
  const apellido = payload.family_name?.trim() || null;

  const resolverExistente = async (existing) => {
    if (existing.google_id === googleId) {
      return existing;
    }
    if (existing.google_id && existing.google_id !== googleId) {
      throw httpError(409, 'El correo electrónico ya está vinculado a otra cuenta de Google');
    }
    const { rows: linked } = await db.query(
      `UPDATE usuarios
       SET google_id = $1,
           apellido = COALESCE(apellido, $2)
       WHERE id_usuario = $3
       RETURNING id_usuario, nombre, apellido, email, telefono, rol, fecha_registro`,
      [googleId, apellido, existing.id_usuario]
    );
    return linked[0];
  };

  const existing = await buscarUsuarioGoogle(googleId, normalizedEmail);
  if (existing) {
    return await resolverExistente(existing);
  }

  try {
    const { rows: inserted } = await db.query(
      `INSERT INTO usuarios (nombre, apellido, email, google_id)
       VALUES ($1, $2, $3, $4)
       RETURNING id_usuario, nombre, apellido, email, telefono, rol, fecha_registro`,
      [nombre, apellido, normalizedEmail, googleId]
    );
    return inserted[0];
  } catch (error) {
    if (error.code === '23505') {
      const concurrent = await buscarUsuarioGoogle(googleId, normalizedEmail);
      if (concurrent) {
        return await resolverExistente(concurrent);
      }
      throw httpError(409, 'El correo electrónico o cuenta de Google ya está registrado');
    }
    throw error;
  }
}

export async function loginWithGoogle(idToken) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new Error('Falta definir GOOGLE_CLIENT_ID en las variables de entorno (.env)');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw httpError(401, 'Token de Google inválido o expirado');
  }

  if (!payload?.sub || !payload?.email || payload.email_verified !== true) {
    throw httpError(401, 'La cuenta de Google no tiene un correo verificado válido');
  }

  const usuarioRow = await obtenerOCrearUsuarioGoogle(payload);
  return crearSesion(usuarioRow);
}

export async function listUsers() {
  const { rows } = await db.query(
    `SELECT id_usuario, nombre, apellido, email, telefono, rol, fecha_registro
     FROM usuarios
     ORDER BY CASE WHEN rol = 'admin' THEN 0 ELSE 1 END, fecha_registro DESC, id_usuario ASC`
  );
  return rows.map(mapUsuario);
}

export async function updateUserRole(idUsuarioObjetivo, nuevoRol, idAdminActual) {
  if (Number(idUsuarioObjetivo) === Number(idAdminActual)) {
    throw httpError(400, 'No puedes modificar tu propio rol de administrador');
  }

  const { rows } = await db.query(
    `UPDATE usuarios
     SET rol = $1
     WHERE id_usuario = $2
     RETURNING id_usuario, nombre, apellido, email, telefono, rol, fecha_registro`,
    [nuevoRol, idUsuarioObjetivo]
  );

  if (!rows[0]) {
    throw httpError(404, 'Usuario no encontrado');
  }

  return mapUsuario(rows[0]);
}
