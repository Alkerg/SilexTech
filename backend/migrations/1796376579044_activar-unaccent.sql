-- Up Migration
-- Necesaria para la búsqueda sin tildes de GET /api/productos/buscar (product.service.js).
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

-- Down Migration
DROP EXTENSION IF EXISTS unaccent;
