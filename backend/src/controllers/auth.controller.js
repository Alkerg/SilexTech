import * as authService from '../services/auth.service.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarRegistro(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Datos de registro inválidos' };
  }

  const { nombre, apellido, email, password, telefono } = body;

  if (typeof nombre !== 'string' || nombre.trim().length === 0) {
    return { error: 'El nombre es obligatorio' };
  }
  if (nombre.trim().length > 100) {
    return { error: 'El nombre no puede superar los 100 caracteres' };
  }

  if (apellido !== undefined && apellido !== null && typeof apellido !== 'string') {
    return { error: 'El apellido debe ser texto' };
  }
  const apellidoLimpio = typeof apellido === 'string' ? apellido.trim() || null : null;
  if (apellidoLimpio && apellidoLimpio.length > 100) {
    return { error: 'El apellido no puede superar los 100 caracteres' };
  }

  if (typeof email !== 'string' || email.trim().length === 0) {
    return { error: 'El correo electrónico es obligatorio' };
  }
  const emailLimpio = email.trim().toLowerCase();
  if (emailLimpio.length > 254 || !EMAIL_REGEX.test(emailLimpio)) {
    return { error: 'El formato del correo electrónico no es válido' };
  }

  if (typeof password !== 'string' || password.length < 6) {
    return { error: 'La contraseña debe tener al menos 6 caracteres' };
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return { error: 'La contraseña no puede superar los 72 caracteres' };
  }

  if (telefono !== undefined && telefono !== null && typeof telefono !== 'string') {
    return { error: 'El teléfono debe ser texto' };
  }
  const telefonoLimpio = typeof telefono === 'string' ? telefono.trim() || null : null;

  return {
    data: {
      nombre: nombre.trim(),
      apellido: apellidoLimpio,
      email: emailLimpio,
      password,
      telefono: telefonoLimpio,
    },
  };
}

function validarLogin(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Datos de inicio de sesión inválidos' };
  }

  const { email, password } = body;

  if (typeof email !== 'string' || email.trim().length === 0) {
    return { error: 'El correo electrónico es obligatorio' };
  }
  const emailLimpio = email.trim().toLowerCase();
  if (emailLimpio.length > 254 || !EMAIL_REGEX.test(emailLimpio)) {
    return { error: 'El formato del correo electrónico no es válido' };
  }

  if (typeof password !== 'string' || password.length === 0) {
    return { error: 'La contraseña es obligatoria' };
  }

  return { data: { email: emailLimpio, password } };
}

export async function register(req, res, next) {
  try {
    const validacion = validarRegistro(req.body);
    if (validacion.error) {
      return res.status(400).json({ error: validacion.error });
    }

    const sesion = await authService.register(validacion.data);
    return res.status(201).json(sesion);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const validacion = validarLogin(req.body);
    if (validacion.error) {
      return res.status(400).json({ error: validacion.error });
    }

    const sesion = await authService.login(validacion.data);
    return res.status(200).json(sesion);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

function validarActualizacionPerfil(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'Datos de perfil inválidos' };
  }

  const { nombre, apellido, email, telefono, password } = body;

  if (typeof nombre !== 'string' || nombre.trim().length === 0) {
    return { error: 'El nombre es obligatorio' };
  }
  if (nombre.trim().length > 100) {
    return { error: 'El nombre no puede superar los 100 caracteres' };
  }

  if (apellido !== undefined && apellido !== null && typeof apellido !== 'string') {
    return { error: 'El apellido debe ser texto' };
  }
  const apellidoLimpio = typeof apellido === 'string' ? apellido.trim() || null : null;
  if (apellidoLimpio && apellidoLimpio.length > 100) {
    return { error: 'El apellido no puede superar los 100 caracteres' };
  }

  if (typeof email !== 'string' || email.trim().length === 0) {
    return { error: 'El correo electrónico es obligatorio' };
  }
  const emailLimpio = email.trim().toLowerCase();
  if (emailLimpio.length > 254 || !EMAIL_REGEX.test(emailLimpio)) {
    return { error: 'El formato del correo electrónico no es válido' };
  }

  if (telefono !== undefined && telefono !== null && typeof telefono !== 'string') {
    return { error: 'El teléfono debe ser texto' };
  }
  const telefonoLimpio = typeof telefono === 'string' ? telefono.trim() || null : null;
  if (telefonoLimpio && telefonoLimpio.length > 30) {
    return { error: 'El teléfono no puede superar los 30 caracteres' };
  }

  let passwordNueva = null;
  if (password !== undefined && password !== null && password !== '') {
    if (typeof password !== 'string' || password.length < 6) {
      return { error: 'La nueva contraseña debe tener al menos 6 caracteres' };
    }
    if (Buffer.byteLength(password, 'utf8') > 72) {
      return { error: 'La contraseña no puede superar los 72 caracteres' };
    }
    passwordNueva = password;
  }

  return {
    data: {
      nombre: nombre.trim(),
      apellido: apellidoLimpio,
      email: emailLimpio,
      telefono: telefonoLimpio,
      password: passwordNueva,
    },
  };
}

export async function me(req, res, next) {
  try {
    const resultado = await authService.getMe(req.user.id_usuario);
    return res.status(200).json(resultado);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

export async function updateMe(req, res, next) {
  try {
    const validacion = validarActualizacionPerfil(req.body);
    if (validacion.error) {
      return res.status(400).json({ error: validacion.error });
    }

    const sesion = await authService.updateMe(req.user.id_usuario, validacion.data);
    return res.status(200).json(sesion);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

export async function google(req, res, next) {
  try {
    const rawToken = req.body?.credential ?? req.body?.idToken ?? req.body?.token;
    if (typeof rawToken !== 'string' || rawToken.trim().length === 0) {
      return res.status(400).json({ error: 'El token de Google es obligatorio' });
    }

    const sesion = await authService.loginWithGoogle(rawToken.trim());
    return res.status(200).json(sesion);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

const ENTERO_POSITIVO = /^[1-9]\d*$/;
const ROLES_VALIDOS = new Set(['admin', 'cliente']);

export async function listUsers(req, res, next) {
  try {
    const users = await authService.listUsers();
    return res.status(200).json(users);
  } catch (error) {
    return next(error);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del usuario no es válido' });
    }

    const { rol } = req.body ?? {};
    if (typeof rol !== 'string' || !ROLES_VALIDOS.has(rol)) {
      return res.status(400).json({ error: 'El rol debe ser "admin" o "cliente"' });
    }

    const user = await authService.updateUserRole(id, rol, req.user.id_usuario);
    return res.status(200).json({ user });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}
