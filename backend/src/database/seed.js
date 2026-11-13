import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function seed() {
  try {
    console.log('Insertando datos');


    const categorias = [
      ['Tarjetas Gráficas', 'GPUs', 'memory'],
      ['Procesadores / CPUs', 'CPUs', 'developer_board'],
      ['Portátiles & Gaming', null, 'laptop_chromebook'],
      ['Monitores & Pantallas', null, 'desktop_windows'],
      ['Almacenamiento & RAM', null, 'hard_drive'],
      ['Periféricos & Audio', null, 'headphones']
    ];

    for (const [nombre, descripcion, icono] of categorias) {
      await pool.query(
        `INSERT INTO categorias (nombre, descripcion, icono)
         SELECT $1, $2, $3
         WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE nombre = $1);`,
        [nombre, descripcion, icono]
      );
    }


    const marcas = ['NVIDIA', 'ASUS', 'AMD', 'Corsair', 'Logitech'];

    for (const nombre of marcas) {
      await pool.query(
        `INSERT INTO marcas (nombre)
         SELECT $1
         WHERE NOT EXISTS (SELECT 1 FROM marcas WHERE nombre = $1);`,
        [nombre]
      );
    }


    await pool.query(`
      UPDATE productos SET marca_id = (SELECT id_marca FROM marcas WHERE nombre = 'NVIDIA')
      WHERE titulo ILIKE '%Nvidia%' AND marca_id IS NULL;
    `);

    await pool.query(`
      UPDATE productos SET marca_id = (SELECT id_marca FROM marcas WHERE nombre = 'ASUS')
      WHERE titulo ILIKE '%Asus%' AND marca_id IS NULL;
    `);

    await pool.query(`
      UPDATE productos SET stock = 10 WHERE stock = 0;
    `);

    console.log('Seed completado con éxito.');
  } catch (error) {
    console.error('Error ejecutando el seed:', error);
  } finally {
    await pool.end();
  }
}

seed();