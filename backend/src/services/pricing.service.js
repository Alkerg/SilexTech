import { calcularEnvio, shippingConfig } from '../config/env.js';

export const redondearMoneda = (monto) => Math.round(monto * 100) / 100;

export const calcularSubtotalItem = (precioUnitario, cantidad) =>
  redondearMoneda(Number(precioUnitario) * Number(cantidad));

/**
 * Calcula `total_items`, `subtotal`, `envio`, `envio_gratis_desde` y `total`
 * a partir de ítems con `{ quantity, subtotal }` o `{ quantity, precio_actual }`.
 */
export function calcularTotales(items, config = shippingConfig) {
  let total_items = 0;
  let subtotal = 0;

  for (const item of items) {
    const quantity = Number(item.quantity);
    const itemSubtotal =
      item.subtotal !== undefined
        ? Number(item.subtotal)
        : calcularSubtotalItem(item.precio_actual, quantity);
    total_items += quantity;
    subtotal += itemSubtotal;
  }

  subtotal = redondearMoneda(subtotal);
  const envio = redondearMoneda(calcularEnvio(subtotal, config));
  const total = redondearMoneda(subtotal + envio);

  return {
    total_items,
    subtotal,
    envio,
    envio_gratis_desde: config.freeFrom,
    total,
  };
}
