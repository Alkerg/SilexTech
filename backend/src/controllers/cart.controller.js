import * as cartService from '../services/cart.service.js';

export async function getCart(req, res, next) {
  try {
    res.json(await cartService.obtenerPorUsuario(req.user.id_usuario));
  } catch (error) {
    next(error);
  }
}
