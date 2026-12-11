import 'dotenv/config';
import db from '../config/db.js';

async function main() {
  const args = process.argv.slice(2);
  const revocar = args.includes('--revoke');
  const email = args.find((arg) => !arg.startsWith('--'))?.trim().toLowerCase();

  if (!email) {
    console.error('Uso: npm run admin:grant -- <email> [--revoke]');
    process.exit(1);
  }

  const nuevoRol = revocar ? 'cliente' : 'admin';

  try {
    const { rows } = await db.query(
      `UPDATE usuarios
       SET rol = $1
       WHERE LOWER(email) = $2
       RETURNING id_usuario, nombre, email, rol`,
      [nuevoRol, email]
    );

    if (rows.length === 0) {
      console.error(`No se encontró ningún usuario con el correo "${email}"`);
      process.exit(1);
    }

    const u = rows[0];
    console.log(`Usuario actualizado: ${u.nombre} <${u.email}> -> rol: ${u.rol}`);
  } finally {
    await db.pool.end();
  }
}

main().catch((err) => {
  console.error('Error al actualizar rol:', err.message);
  process.exit(1);
});
