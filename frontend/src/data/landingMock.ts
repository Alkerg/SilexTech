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

// Nombres, iconos y subcategorías tomados directamente de Penpot.
export const categoriasMock: Categoria[] = [
  {
    id_categoria: 1,
    nombre: 'Tarjetas Gráficas',
    descripcion: null,
    icono: 'memory',
    subcategorias: [
      { id_subcategoria: 1, nombre: 'RTX 40 Series' },
      { id_subcategoria: 2, nombre: 'Radeon RX 7000' },
      { id_subcategoria: 3, nombre: 'Workstation & AI GPUs' },
    ],
  },
  {
    id_categoria: 2,
    nombre: 'Procesadores / CPUs',
    descripcion: null,
    icono: 'developer_board',
    subcategorias: [
      { id_subcategoria: 4, nombre: 'Intel Core 14th Gen' },
      { id_subcategoria: 5, nombre: 'AMD Ryzen 7000 / 9000' },
      { id_subcategoria: 6, nombre: 'Coolers & Líquida' },
    ],
  },
  {
    id_categoria: 3,
    nombre: 'Portátiles & Gaming',
    descripcion: null,
    icono: 'laptop_chromebook',
    subcategorias: [
      { id_subcategoria: 7, nombre: 'Laptops Gaming' },
      { id_subcategoria: 8, nombre: 'Ultrabooks de Trabajo' },
      { id_subcategoria: 9, nombre: 'Accesorios para Portátil' },
    ],
  },
  {
    id_categoria: 4,
    nombre: 'Monitores & Pantallas',
    descripcion: null,
    icono: 'desktop_windows',
    subcategorias: [
      { id_subcategoria: 10, nombre: 'OLED & Curvos' },
      { id_subcategoria: 11, nombre: '240Hz+ eSports' },
      { id_subcategoria: 12, nombre: '4K Profesionales' },
    ],
  },
  {
    id_categoria: 5,
    nombre: 'ALMACENAMIENTO & RAM',
    descripcion: null,
    icono: 'hard_drive',
    subcategorias: [
      { id_subcategoria: 13, nombre: 'SSD NVMe PCIe 4.0 / 5.0' },
      { id_subcategoria: 14, nombre: 'Memoria DDR5' },
      { id_subcategoria: 15, nombre: 'Discos Externos' },
    ],
  },
  {
    id_categoria: 6,
    nombre: 'Periféricos & Audio',
    descripcion: null,
    icono: 'headphones',
    subcategorias: [
      { id_subcategoria: 16, nombre: 'Teclados Mecánicos Custom' },
      { id_subcategoria: 17, nombre: 'Ratones Ultraligeros' },
      { id_subcategoria: 18, nombre: 'Auriculares Hi-Fi' },
    ],
  },
];
