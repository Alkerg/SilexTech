import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import db from './src/config/db.js';
import routes from './src/routes/index.js';

const app = express();

app.set('trust proxy', 1);

app.use(cors());
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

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
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
});

export default app;
