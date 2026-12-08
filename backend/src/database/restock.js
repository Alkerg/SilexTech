import db from '../config/db.js';
import { reponerStock } from '../services/inventory.service.js';

const [productId, cantidad] = process.argv.slice(2);

if (!productId || !cantidad) {
  console.error('Uso: npm run stock:add -- <productId> <cantidad>');
  process.exit(1);
}

try {
  const actualizado = await reponerStock(productId, cantidad);
  console.log(
    `Stock actualizado: #${actualizado.id} (${actualizado.titulo}) -> ${actualizado.stock} unidades`
  );
} catch (error) {
  console.error('Error al reponer stock:', error.message);
  process.exitCode = 1;
} finally {
  await db.pool.end();
}
