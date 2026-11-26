import db from '../config/db.js';
import { hashPassword, signToken } from '../utils/auth.utils.js';

function conflictError(message) {
  const err = new Error(message);
  err.statusCode = 409;
  return err;
}

export async function register({ nombre, apellido, email, password, telefono }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db.query(
    'SELECT 1 FROM usuarios WHERE LOWER(email) = $1 LIMIT 1',
    [normalizedEmail]
  );
  if (existing.rowCount > 0) {
    throw conflictError('El correo electrónico ya está registrado');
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
      throw conflictError('El correo electrónico ya está registrado');
    }
    throw error;
  }

  const row = rows[0];
  const user = {
    id_usuario: Number(row.id_usuario),
    nombre: row.nombre,
    apellido: row.apellido ?? '',
    email: row.email,
    telefono: row.telefono ?? null,
    rol: row.rol,
    fecha_registro: row.fecha_registro,
  };

  const token = signToken({
    id_usuario: user.id_usuario,
    email: user.email,
    rol: user.rol,
  });

  return { user, token };
}
