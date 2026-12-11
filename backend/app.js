import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from './src/config/db.js';
import routes from './src/routes/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.set('trust proxy', 1);

const ORIGENES_PERMITIDOS = (
  process.env.CORS_ORIGINS ||
  'https://silex-tech.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173'
)
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || ORIGENES_PERMITIDOS.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(morgan('dev'));
app.use(express.json({ limit: '8mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/', (req, res) => {
  res.send('DB FUNCIONANDO');
});

app.get('/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch (error) {
    res.status(503).json({ status: 'error', error: error.message });
  }
});

app.use('/api', routes);

// eslint-disable-next-line no-unused-vars
app.use((error, req, res, _next) => {
  if (error?.type === 'entity.too.large' || error?.status === 413) {
    return res.status(413).json({ error: 'El cuerpo de la solicitud supera el tamaño máximo permitido' });
  }
  if (error?.type === 'entity.parse.failed' || (error instanceof SyntaxError && error?.status === 400)) {
    return res.status(400).json({ error: 'JSON malformado en el cuerpo de la solicitud' });
  }
  console.error(error);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

export default app;
