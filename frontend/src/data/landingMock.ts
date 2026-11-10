// Datos locales temporales de la landing. Se reemplazarán por getProductos()/getCategorias() de services/api.ts
import p1 from '../assets/landing/p1.jpg';
import p2 from '../assets/landing/p2.jpg';
import p3 from '../assets/landing/p3.jpg';
import p4 from '../assets/landing/p4.jpg';
import p5 from '../assets/landing/p5.jpg';
import p6 from '../assets/landing/p6.jpg';
import p7 from '../assets/landing/p7.jpg';
import p8 from '../assets/landing/p8.jpg';
import fondoOferta from '../assets/landing/fondo-imag.jpg';
import type { Categoria, ProductoConCategoria } from '../types/database';

const producto = (
  id: number,
  categoria_nombre: string,
  titulo: string,
  precio: number,
  imagen_url: string,
  precio_oferta: number | null = null,
): ProductoConCategoria => ({
  id,
  titulo,
  descripcion: null,
  precio,
  imagen_url,
  en_oferta: precio_oferta !== null,
  precio_oferta,
  id_categoria: null,
  categoria_nombre,
});

export const productosDestacados: ProductoConCategoria[] = [
  producto(1, 'Tarjeta Gráfica', 'ASUS ROG Strix GeForce RTX 4080 Super 16GB', 1099.99, p1),
  producto(2, 'PC Gaming Completo', 'SilexTech Apex Alpha (Ryzen 9 / RTX 4080)', 2799, p2, 2499),
  producto(3, 'Monitor Curvo', 'LG UltraGear 34" OLED 800R Curved 240Hz', 899.99, p3),
  producto(4, 'Memoria RAM', 'Corsair Dominator Titanium RGB 64GB DDR5', 289.99, p4),
  producto(5, 'Portátil Gaming', 'Razer Blade 16 (QHD+ 240Hz, i9, RTX 4080)', 3199.99, p5),
  producto(6, 'Almacenamiento SSD', 'WD_BLACK 4TB SN850X NVMe Gen4 Heatsink', 299.99, p6),
  producto(7, 'Chasis & Gabinete', 'Lian Li O11 Dynamic EVO RGB - Obsidian', 159.99, p7),
  producto(8, 'Teclado Mecánico', 'Keychron Q1 Pro Custom Wireless CNC', 199.99, p8),
];

export const productosEnOferta: ProductoConCategoria[] = [
  {
    ...producto(9, 'Tarjeta Gráfica', 'Apex Predator RTX 4090', 3899, fondoOferta, 3249),
    descripcion:
      'Rendimiento extremo con refrigeración líquida 360mm y arquitectura de binned silicon para máxima fluidez en 4K.',
  },
];

// Nombres tomados de los grupos del dropdown de Penpot.
export const categoriasMock: Categoria[] = [
  'Tarjetas Gráficas',
  'Procesadores / CPUs',
  'Portátiles & Gaming',
  'Monitores & Pantallas',
  'Almacenamiento & RAM',
  'Periféricos & Audio',
].map((nombre, i) => ({ id_categoria: i + 1, nombre, descripcion: null }));
