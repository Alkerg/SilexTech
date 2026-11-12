import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import environment from './src/config/env.js';
import db from './src/config/db.js';
import routes from './src/routes/index.js';

dotenv.config();

const app = express();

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

app.listen(environment.PORT, () => {
  console.log(`Backend corriendo en http://localhost:${environment.PORT}`);
});
