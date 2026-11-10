import { useState } from 'react';
import ProductCard from '../../components/ProductCard/ProductCard';
import p1 from '../../assets/landing/p1.jpg';
import p2 from '../../assets/landing/p2.jpg';
import p3 from '../../assets/landing/p3.jpg';
import p4 from '../../assets/landing/p4.jpg';
import p5 from '../../assets/landing/p5.jpg';
import p6 from '../../assets/landing/p6.jpg';
import p7 from '../../assets/landing/p7.jpg';
import p8 from '../../assets/landing/p8.jpg';
import Footer from '../Footer/Footer';
import OffersCarousel from '../../components/OffersCarousel/OffersCarousel';
import Navbar from '../Navbar/Navbar';



const productosDestacados = [
  {
    category: 'Tarjeta Gráfica',
    name: 'ASUS ROG Strix GeForce RTX 4080 Super 16GB',
    price: 1099.99,
    imageUrl: p1,
  },
  {
    category: 'PC Gaming Completo',
    name: 'SilexTech Apex Alpha (Ryzen 9 / RTX 4080)',
    price: 2499,
    originalPrice: 2799,
    imageUrl: p2,
  },
  {
    category: 'Monitor Curvo',
    name: 'LG UltraGear 34" OLED 800R Curved 240Hz',
    price: 899.99,
    imageUrl: p3,
  },
  {
    category: 'Memoria RAM',
    name: 'Corsair Dominator Titanium RGB 64GB DDR5',
    price: 289.99,
    imageUrl: p4,
  },
  {
    category: 'Portátil Gaming',
    name: 'Razer Blade 16 (QHD+ 240Hz, i9, RTX 4080)',
    price: 3199.99,
    imageUrl: p5,
  },
  {
    category: 'Almacenamiento SSD',
    name: 'WD_BLACK 4TB SN850X NVMe Gen4 Heatsink',
    price: 299.99,
    imageUrl: p6,
  },
  {
    category: 'Chasis & Gabinete',
    name: 'Lian Li O11 Dynamic EVO RGB - Obsidian',
    price: 159.99,
    imageUrl: p7,
  },
  {
    category: 'Teclado Mecánico',
    name: 'Keychron Q1 Pro Custom Wireless CNC',
    price: 199.99,
    imageUrl: p8,
  },
];







export default function LandingPage() {
  const [cartCount, setCartCount] = useState(0);

  const onAdd = () => setCartCount((count) => count + 1);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar cartCount={cartCount} />

      <main className="mx-auto flex w-full max-w-[1280px] flex-col gap-20 px-8 pt-8 pb-20">
        <OffersCarousel />

        <section className="flex w-full flex-col items-start gap-8">
            <div className="flex w-full items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex flex-col items-start gap-1">
                <h2 className="text-2xl leading-8 font-bold tracking-[-0.6px] text-slate-900">
                    Artículos Destacados
                </h2>
                <p className="text-xs text-slate-600">
                    Selección de hardware de precisión en oferta y entrega inmediata
                </p>
                </div>
            </div>

            <div className="flex w-full flex-wrap items-stretch gap-6">
                {productosDestacados.map((producto) => (
                    <ProductCard key={producto.name} {...producto} onAdd={onAdd} />
                ))}
            </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
