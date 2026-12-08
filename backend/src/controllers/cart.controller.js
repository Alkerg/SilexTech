import { shippingConfig } from '../config/env.js';
import * as cartService from '../services/cart.service.js';
import { InventoryError } from '../services/inventory.service.js';

const ENTERO_POSITIVO = /^[1-9]\d*$/;
const ITEMS_MAXIMOS_MERGE = 50;

export function getConfig(_req, res) {
  res.json(shippingConfig);
}

const esIdValido = (valor) =>
  (typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0) ||
  (typeof valor === 'string' && ENTERO_POSITIVO.test(valor) && valor.length <= 18);

const manejarError = (error, res, next) => {
  if (error instanceof cartService.CartError || error instanceof InventoryError) {
    return res.status(error.status).json({ error: error.message, ...error.detalles });
  }
  return next(error);
};

export async function getCart(req, res, next) {
  try {
    res.json(await cartService.obtenerPorUsuario(req.user.id_usuario));
  } catch (error) {
    manejarError(error, res, next);
  }
}

export async function addItem(req, res, next) {
  try {
    const { product_id, quantity = 1 } = req.body ?? {};
    if (!esIdValido(product_id)) {
      return res.status(400).json({ error: 'Debe enviar un "product_id" válido' });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > cartService.CANTIDAD_MAXIMA) {
      return res.status(400).json({
        error: `La "quantity" debe ser un entero entre 1 y ${cartService.CANTIDAD_MAXIMA}`,
      });
    }

    const carrito = await cartService.agregarItem(req.user.id_usuario, String(product_id), quantity);
    res.status(201).json(carrito);
  } catch (error) {
    manejarError(error, res, next);
  }
}

export async function updateItemQuantity(req, res, next) {
  try {
    const { productId } = req.params;
    const { quantity } = req.body ?? {};
    if (!esIdValido(productId)) {
      return res.status(400).json({ error: 'El "productId" no es válido' });
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > cartService.CANTIDAD_MAXIMA) {
      return res.status(400).json({
        error: `La "quantity" debe ser un entero entre 1 y ${cartService.CANTIDAD_MAXIMA}`,
      });
    }

    const carrito = await cartService.actualizarCantidad(req.user.id_usuario, productId, quantity);
    res.json(carrito);
  } catch (error) {
    manejarError(error, res, next);
  }
}

export async function removeItem(req, res, next) {
  try {
    const { productId } = req.params;
    if (!esIdValido(productId)) {
      return res.status(400).json({ error: 'El "productId" no es válido' });
    }

    const carrito = await cartService.eliminarItem(req.user.id_usuario, productId);
    res.json(carrito);
  } catch (error) {
    manejarError(error, res, next);
  }
}

export async function clearCart(req, res, next) {
  try {
    res.json(await cartService.vaciarCarrito(req.user.id_usuario));
  } catch (error) {
    manejarError(error, res, next);
  }
}

export async function mergeCart(req, res, next) {
  try {
    const items = req.body?.items;
    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'Debe enviar un arreglo "items"' });
    }
    if (items.length > ITEMS_MAXIMOS_MERGE) {
      return res.status(400).json({
        error: `No se pueden fusionar más de ${ITEMS_MAXIMOS_MERGE} productos a la vez`,
      });
    }

    const acumulados = new Map();
    for (const item of items) {
      if (!item || typeof item !== 'object' || !esIdValido(item.product_id)) {
        return res.status(400).json({ error: 'Cada item debe tener un "product_id" válido' });
      }
      const quantity = item.quantity ?? 1;
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > cartService.CANTIDAD_MAXIMA) {
        return res.status(400).json({
          error: `Cada item debe tener una "quantity" entera entre 1 y ${cartService.CANTIDAD_MAXIMA}`,
        });
      }
      const id = String(item.product_id);
      acumulados.set(id, (acumulados.get(id) ?? 0) + quantity);
    }

    const normalizados = Array.from(acumulados, ([product_id, quantity]) => ({ product_id, quantity }));
    const carrito = await cartService.fusionarCarrito(req.user.id_usuario, normalizados);
    res.json(carrito);
  } catch (error) {
    manejarError(error, res, next);
  }
}
