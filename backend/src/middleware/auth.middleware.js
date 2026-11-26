import { verifyToken } from '../utils/auth.utils.js';

const BEARER_REGEX = /^Bearer\s+(\S+)$/i;

export function requireAuth(req, res, next) {
  const authHeader = req.headers?.authorization;
  if (typeof authHeader !== 'string') {
    return res.status(401).json({ error: 'Token de autenticación requerido' });
  }

  const match = BEARER_REGEX.exec(authHeader.trim());
  if (!match) {
    return res.status(401).json({ error: 'Formato de autorización inválido. Use Bearer <token>' });
  }

  try {
    const decoded = verifyToken(match[1]);
    if (!decoded || typeof decoded !== 'object' || decoded.id_usuario === undefined) {
      return res.status(401).json({ error: 'Token inválido' });
    }

    req.user = {
      id_usuario: decoded.id_usuario,
      email: decoded.email,
      rol: decoded.rol,
    };
    return next();
  } catch (error) {
    const mensaje = error?.name === 'TokenExpiredError' ? 'La sesión ha expirado' : 'Token inválido';
    return res.status(401).json({ error: mensaje });
  }
}

export default requireAuth;
