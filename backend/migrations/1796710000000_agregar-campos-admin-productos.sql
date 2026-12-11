-- Up Migration
ALTER TABLE productos
  ADD COLUMN IF NOT EXISTS activo BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS en_carrusel BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS orden_carrusel INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS productos_activo_idx
  ON productos (activo);

CREATE INDEX IF NOT EXISTS productos_carrusel_idx
  ON productos (en_carrusel, orden_carrusel)
  WHERE activo = TRUE AND en_carrusel = TRUE;

-- Down Migration
DROP INDEX IF EXISTS productos_carrusel_idx;
DROP INDEX IF EXISTS productos_activo_idx;

ALTER TABLE productos
  DROP COLUMN IF EXISTS orden_carrusel,
  DROP COLUMN IF EXISTS en_carrusel,
  DROP COLUMN IF EXISTS activo;
