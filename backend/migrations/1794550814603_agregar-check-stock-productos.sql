-- Up Migration
ALTER TABLE productos
ADD CONSTRAINT check_stock_no_negativo CHECK (stock >= 0);

-- Down Migration
ALTER TABLE productos
DROP CONSTRAINT IF EXISTS check_stock_no_negativo;