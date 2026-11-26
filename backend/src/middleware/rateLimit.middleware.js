import rateLimit from 'express-rate-limit';

const VENTANA_15_MIN = 15 * 60 * 1000;

export function crearAuthLimiter({ windowMs = VENTANA_15_MIN, limit = 10, error }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error },
  });
}

export const loginLimiter = crearAuthLimiter({
  limit: Number(process.env.AUTH_LOGIN_MAX) || 10,
  error: 'Demasiados intentos de inicio de sesión. Inténtalo de nuevo en 15 minutos',
});

export const registerLimiter = crearAuthLimiter({
  limit: Number(process.env.AUTH_REGISTER_MAX) || 10,
  error: 'Demasiados intentos de registro. Inténtalo de nuevo en 15 minutos',
});
