import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import pg from 'pg';

const { Pool } = pg;

export const DEMO_USER = {
  nombre: 'Alex',
  apellido: 'Vance',
  email: (process.env.DEMO_USER_EMAIL || 'demo@silextech.com').trim().toLowerCase(),
  password: process.env.DEMO_USER_PASSWORD || 'demo1234',
  telefono: '+51 999 888 777',
  rol: 'cliente',
};

export const ADMIN_USER = {
  nombre: 'Admin',
  apellido: 'SilexTech',
  email: (process.env.ADMIN_USER_EMAIL || 'admin@silextech.com').trim().toLowerCase(),
  password: process.env.ADMIN_USER_PASSWORD || 'admin1234',
  telefono: '+51 999 000 001',
  rol: 'admin',
};

export async function seedAdminUser(dbClient) {
  const passwordHash = await bcrypt.hash(ADMIN_USER.password, 10);
  await dbClient.query(
    `INSERT INTO usuarios (nombre, apellido, email, password_hash, telefono, rol)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO UPDATE SET
       nombre = EXCLUDED.nombre,
       apellido = EXCLUDED.apellido,
       password_hash = EXCLUDED.password_hash,
       telefono = EXCLUDED.telefono,
       rol = 'admin'`,
    [
      ADMIN_USER.nombre,
      ADMIN_USER.apellido,
      ADMIN_USER.email,
      passwordHash,
      ADMIN_USER.telefono,
      ADMIN_USER.rol,
    ]
  );
}

export async function seedDemoUser(dbClient) {
  const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
  await dbClient.query(
    `INSERT INTO usuarios (nombre, apellido, email, password_hash, telefono, rol)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (email) DO UPDATE SET
       nombre = EXCLUDED.nombre,
       apellido = EXCLUDED.apellido,
       password_hash = EXCLUDED.password_hash,
       telefono = EXCLUDED.telefono`,
    [
      DEMO_USER.nombre,
      DEMO_USER.apellido,
      DEMO_USER.email,
      passwordHash,
      DEMO_USER.telefono,
      DEMO_USER.rol,
    ]
  );
}

async function seed() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  try {
    console.log('Sincronizando datos iniciales...');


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

    // 2. Marcas
    const marcas = ['NVIDIA', 'ASUS', 'AMD', 'Corsair', 'Logitech'];

    for (const nombre of marcas) {
      await pool.query(
        `INSERT INTO marcas (nombre)
         SELECT $1
         WHERE NOT EXISTS (SELECT 1 FROM marcas WHERE nombre = $1);`,
        [nombre]
      );
    }

    // 3. Productos 
    const productos = [
      {
        titulo: 'Placa de video Nvidia GeForce RTX 4090',
        descripcion: 'Este componente electrónico procesa los gráficos de alta gama',
        precio: 19899.00,
        imagen_url: 'https://http2.mlstatic.com/D_NQ_NP_2X_placeholder1.webp',
        en_oferta: false,
        precio_oferta: null,
        id_categoria: 1,
        id_subcategoria: 19,
        marca_id: 1,
        stock: 0
      },
      {
        titulo: 'Laptop Asus Tuf Gaming A16 R7 16gb 512gb',
        descripcion: 'La Laptop Asus Tuf Gaming A16 R7 es ideal para gaming y productividad',
        precio: 4913.00,
        imagen_url: 'https://http2.mlstatic.com/D_NQ_NP_2X_placeholder2.webp',
        en_oferta: false,
        precio_oferta: null,
        id_categoria: 3,
        id_subcategoria: 25,
        marca_id: 2,
        stock: 10
      },
      {
        titulo: 'Monitor Asus Rog Strix XG27ACMES 27',
        descripcion: 'MONITOR ASUS ROG STRIX XG27ACMES 27 pulgadas',
        precio: 1105.00,
        imagen_url: 'https://http2.mlstatic.com/D_NQ_NP_2X_placeholder3.webp',
        en_oferta: true,
        precio_oferta: 900.00,
        id_categoria: 4,
        id_subcategoria: 29,
        marca_id: 2,
        stock: 10
      }
    ];

    for (const p of productos) {
      await pool.query(
        `INSERT INTO productos (
           titulo, descripcion, precio, imagen_url, en_oferta,
           precio_oferta, id_categoria, id_subcategoria, marca_id, stock
         )
         SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9, $10
         WHERE NOT EXISTS (SELECT 1 FROM productos WHERE titulo ILIKE $1 || '%');`,
        [
          p.titulo, p.descripcion, p.precio, p.imagen_url, p.en_oferta,
          p.precio_oferta, p.id_categoria, p.id_subcategoria, p.marca_id, p.stock
        ]
      );
    }


    await pool.query(`
      INSERT INTO producto_imagenes (producto_id, url, orden)
      SELECT id, imagen_url, 1
      FROM productos
      WHERE imagen_url IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM producto_imagenes WHERE producto_id = productos.id AND orden = 1
        );
    `);

    // 4. Usuario demo y administrador
    await seedDemoUser(pool);
    console.log(`Usuario demo listo: ${DEMO_USER.email}`);

    await seedAdminUser(pool);
    console.log(`Usuario admin listo: ${ADMIN_USER.email}`);

    console.log('Seed sincronizado con éxito.');
  } catch (error) {
    console.error('Error ejecutando el seed:', error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  seed();
}