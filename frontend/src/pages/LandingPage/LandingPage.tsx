import ProductCard from '../../components/ProductCard/ProductCard';
import Footer from '../Footer/Footer';
import OffersCarousel from '../../components/OffersCarousel/OffersCarousel';
import Navbar from '../Navbar/Navbar';
import { useCart } from '../../context/CartContext';
import { categoriasMock, productosDestacados, productosEnOferta } from '../../data/landingMock';

// TODO: reemplazar los datos locales por getProductos()/getCategorias() cuando se sincronice con el backend.
export default function LandingPage() {
  const { agregar } = useCart();

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar categorias={categoriasMock} />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-20 px-8 pt-8 pb-20">
        <OffersCarousel productos={productosEnOferta} />

        <section className="flex w-full flex-col items-start gap-8">
          <div className="flex w-full items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex flex-col items-start gap-1">
              <h2 className="text-2xl leading-8 font-bold tracking-[-0.6px] text-slate-900">Artículos Destacados</h2>
              <p className="text-xs text-slate-600">
                Selección de hardware de precisión en oferta y entrega inmediata
              </p>
            </div>
          </div>

          <div className="flex w-full flex-wrap items-stretch gap-6">
            {productosDestacados.map((p) => {
              const enOferta = !!p.en_oferta && p.precio_oferta !== null && p.precio_oferta < p.precio;
              return (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  category={p.categoria_nombre ?? 'Sin categoría'}
                  name={p.titulo}
                  price={enOferta ? p.precio_oferta! : p.precio}
                  originalPrice={enOferta ? p.precio : undefined}
                  imageUrl={p.imagen_url ?? undefined}
                  onAdd={() => agregar(p.id)}
                />
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
