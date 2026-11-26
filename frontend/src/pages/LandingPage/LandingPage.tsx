import { useCallback, useEffect, useState } from 'react';
import ProductCard from '../../components/ProductCard/ProductCard';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import OffersCarousel from '../../components/OffersCarousel/OffersCarousel';
import Navbar from '../../shared/Navbar/Navbar';
import { useCart } from '../../context/CartContext';
import { categoriasMock } from '../../data/landingMock';
import { getCategorias, getProductos } from '../../services/api';
import type { Categoria, ProductoConCategoria } from '../../types/database';

function tieneOfertaValida(p: ProductoConCategoria): boolean {
  return Boolean(p.en_oferta) && p.precio_oferta !== null && p.precio_oferta < p.precio;
}

export default function LandingPage() {
  const { agregar } = useCart();
  const [productos, setProductos] = useState<ProductoConCategoria[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [prodsData, catsData] = await Promise.all([
        getProductos(),
        getCategorias().catch((err) => {
          console.warn('Error al cargar categorías desde la API:', err);
          return [] as Categoria[];
        }),
      ]);
      setProductos(prodsData);
      setCategorias(catsData);
    } catch (err) {
      console.error('Error al cargar productos desde la API:', err);
      setError('No se pudieron cargar los productos desde la base de datos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  const productosEnOferta = productos.filter(tieneOfertaValida);

  const renderProducto = (p: ProductoConCategoria) => {
    const enOferta = tieneOfertaValida(p);
    return (
      <ProductCard
        key={p.id}
        id={p.id}
        category={p.categoria_nombre ?? 'Sin categoría'}
        brand={p.marca_nombre}
        name={p.titulo}
        price={enOferta ? p.precio_oferta! : p.precio}
        originalPrice={enOferta ? p.precio : undefined}
        imageUrl={p.imagen_url ?? undefined}
        onAdd={() => agregar(p.id)}
      />
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar categorias={categorias.length > 0 ? categorias : categoriasMock} />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pt-6 pb-12 sm:px-6 lg:gap-20 lg:px-8 lg:pt-8 lg:pb-20">
        {cargando ? (
          <div className="h-80 w-full animate-pulse rounded-2xl bg-slate-200 sm:h-96 lg:h-115" />
        ) : (
          <OffersCarousel productos={productos} />
        )}

        {!cargando && !error && productosEnOferta.length > 0 && (
          <section className="flex w-full flex-col items-start gap-8">
            <div className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
              <div className="flex flex-col items-start gap-1">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-rose-600" />
                  <h2 className="text-2xl leading-8 font-bold tracking-[-0.6px] text-slate-900">
                    En Oferta
                  </h2>
                </div>
                <p className="text-xs text-slate-600">
                  Descuentos especiales por tiempo limitado
                </p>
              </div>
              <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                {productosEnOferta.length} {productosEnOferta.length === 1 ? 'oferta activa' : 'ofertas activas'}
              </span>
            </div>

            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {productosEnOferta.map(renderProducto)}
            </div>
          </section>
        )}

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

          {cargando ? (
            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="flex h-90.25 w-full animate-pulse flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div className="h-48 w-full rounded-md bg-slate-100" />
                  <div className="flex flex-col gap-2">
                    <div className="h-3 w-20 rounded bg-slate-100" />
                    <div className="h-4 w-3/4 rounded bg-slate-100" />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="h-6 w-24 rounded bg-slate-100" />
                    <div className="h-9 w-24 rounded-md bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-700">
              <p className="font-medium">{error}</p>
              <Button variant="danger" onClick={cargarDatos}>
                Reintentar conexión
              </Button>
            </div>
          ) : productos.length === 0 ? (
            <div className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              <p className="text-base font-medium">No se encontraron productos disponibles en la base de datos.</p>
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {productos.map(renderProducto)}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
