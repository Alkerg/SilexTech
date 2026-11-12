import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carga .env tanto si se ejecuta desde /backend como desde la raíz del proyecto
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const environment = {
  PORT: process.env.PORT || 3000,
  DATABASE_URL: process.env.DATABASE_URL,
};

export default environment;
