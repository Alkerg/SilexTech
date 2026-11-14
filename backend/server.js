import app from './app.js';
import environment from './src/config/env.js';

app.listen(environment.PORT, () => {
  console.log(`Backend corriendo en http://localhost:${environment.PORT}`);
});
