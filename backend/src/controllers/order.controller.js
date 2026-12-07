import * as orderService from '../services/order.service.js';

const ENTERO_POSITIVO = /^[1-9]\d*$/;
const ITEMS_MAXIMOS = 50;
const CANTIDAD_MAXIMA = 99;

const esIdValido = (valor) =>
  (typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0) ||
  (typeof valor === 'string' && ENTERO_POSITIVO.test(valor) && valor.length <= 18);

/** Valida `{ items: [{ id_producto, cantidad }] }` y une los productos repetidos. */
function validarItems(body) {
  const items = body?.items;
  if (!Array.isArray(items) || items.length === 0) {
    return { error: 'El pedido debe incluir al menos un producto en "items"' };
  }
  if (items.length > ITEMS_MAXIMOS) {
    return { error: `El pedido no puede tener más de ${ITEMS_MAXIMOS} productos distintos` };
  }

  const cantidades = new Map();
  for (const item of items) {
    if (!item || typeof item !== 'object' || !esIdValido(item.id_producto)) {
      return { error: 'Cada item debe tener un "id_producto" válido' };
    }
    if (!Number.isInteger(item.cantidad) || item.cantidad < 1) {
      return { error: 'Cada item debe tener una "cantidad" entera mayor que 0' };
    }
    const id = String(item.id_producto);
    cantidades.set(id, (cantidades.get(id) ?? 0) + item.cantidad);
  }

  const data = [];
  for (const [id_producto, cantidad] of cantidades) {
    if (cantidad > CANTIDAD_MAXIMA) {
      return { error: `No se pueden pedir más de ${CANTIDAD_MAXIMA} unidades de un mismo producto` };
    }
    data.push({ id_producto, cantidad });
  }
  if (data.length > ITEMS_MAXIMOS) {
    return { error: `El pedido no puede tener más de ${ITEMS_MAXIMOS} productos distintos` };
  }
  return { data };
}

export async function list(req, res, next) {
  try {
    res.json(await orderService.listarPorUsuario(req.user.id_usuario));
  } catch (error) {
    next(error);
  }
}

export async function getById(req, res, next) {
  try {
    const { id } = req.params;
    if (!ENTERO_POSITIVO.test(id)) {
      return res.status(400).json({ error: 'El id del pedido no es válido' });
    }

    const pedido = await orderService.getById(id, req.user.id_usuario);
    if (!pedido) {
      return res.status(404).json({ error: 'Pedido no encontrado' });
    }

    res.json(pedido);
  } catch (error) {
    next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { data, error } = validarItems(req.body);
    if (error) {
      return res.status(400).json({ error });
    }

    const pedido = await orderService.crear(req.user.id_usuario, data);
    res.status(201).json(pedido);
  } catch (error) {
    if (error instanceof orderService.PedidoError) {
      return res.status(error.status).json({ error: error.message, ...error.detalles });
    }
    next(error);
  }
}
