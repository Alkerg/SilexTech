import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const numeroNoNegativo = (valor, respaldo) => {
  const n = Number(valor);
  return valor !== undefined && valor !== '' && Number.isFinite(n) && n >= 0 ? n : respaldo;
};

export const shippingConfig = {
  flatRate: numeroNoNegativo(process.env.SHIPPING_FLAT_RATE, 9.99),
  freeFrom: numeroNoNegativo(process.env.SHIPPING_FREE_FROM, 100),
};

export const calcularEnvio = (subtotal, config = shippingConfig) =>
  !(subtotal > 0) || subtotal >= config.freeFrom ? 0 : config.flatRate;

const environment = {
  PORT: process.env.PORT || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  SHIPPING: shippingConfig,
};

export default environment;
