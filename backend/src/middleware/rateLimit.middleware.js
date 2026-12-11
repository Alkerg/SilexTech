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

export const orderLimiter = crearAuthLimiter({
  limit: Number(process.env.ORDER_RATE_LIMIT_MAX) || 20,
  error: 'Demasiados pedidos realizados en poco tiempo. Inténtalo de nuevo en 15 minutos',
});

export const uploadLimiter = crearAuthLimiter({
  limit: Number(process.env.UPLOAD_RATE_LIMIT_MAX) || 30,
  error: 'Demasiadas subidas de archivos en poco tiempo. Inténtalo de nuevo en 15 minutos',
});

export const cartWriteLimiter = crearAuthLimiter({
  limit: Number(process.env.CART_WRITE_RATE_LIMIT_MAX) || 60,
  error: 'Demasiadas modificaciones al carrito. Inténtalo de nuevo en unos minutos',
});
