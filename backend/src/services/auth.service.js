import db from '../config/db.js';
import { comparePassword, hashPassword, signToken } from '../utils/auth.utils.js';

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
