-- Up Migration
DROP TABLE IF EXISTS carrito_item;
DROP TABLE IF EXISTS carritos;

-- Down Migration
-- Las tablas legacy fueron reemplazadas por carts y cart_items.
