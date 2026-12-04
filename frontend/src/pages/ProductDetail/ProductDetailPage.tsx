import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard/ProductCard';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import { useCart } from '../../context/CartContext';
import { buscarProductos, getProductoPorId } from '../../services/api';
import { priceFormatter } from '../../shared/priceFormatter';
import type { ProductoConCategoria } from '../../types/database';

const MAX_RELACIONADOS = 4;
const IMAGEN_FALLBACK = 'https://placehold.co/600x600/png?text=Sin+Imagen';

const tieneOferta = (p: ProductoConCategoria) =>
  Boolean(p.en_oferta) && p.precio_oferta !== null && p.precio_oferta < p.precio;
const precioFinal = (p: ProductoConCategoria) => (tieneOferta(p) ? p.precio_oferta! : p.precio);

export default function ProductDetailPage() {
  const { id } = useParams();
  const [producto, setProducto] = useState<ProductoConCategoria | null>(null);
  const [relacionados, setRelacionados] = useState<ProductoConCategoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  useEffect(() => {
    let vigente = true;

    const cargar = async () => {
      setCargando(true);
      setError(null);
      setProducto(null);
      setRelacionados([]);

      if (!id) {
        setCargando(false);
        return;
      }

      let encontrado: ProductoConCategoria | null;
      try {
        encontrado = await getProductoPorId(id);
      } catch (err) {
        console.error('Error al cargar el producto:', err);
        if (vigente) {
          setError('No se pudo cargar el producto desde la base de datos.');
          setCargando(false);
        }
        return;
      }
      if (!vigente) return;

      setProducto(encontrado);
      setCargando(false);

      if (encontrado?.id_categoria == null) return;
      try {
        // Se pide uno extra porque el propio producto puede venir entre los resultados.
        const { items } = await buscarProductos({
          categoria: encontrado.id_categoria,
          limite: MAX_RELACIONADOS + 1,
        });
        if (!vigente) return;
        setRelacionados(items.filter((p) => p.id !== encontrado.id).slice(0, MAX_RELACIONADOS));
      } catch (err) {
        console.error('Error al cargar productos relacionados:', err);
      }
    };

    cargar();
    return () => {
      vigente = false;
    };
  }, [id, intento]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 pt-4 pb-12 sm:px-6 lg:gap-12 lg:px-8 lg:pt-6">
        {cargando ? (
          <SkeletonDetalle />
        ) : error ? (
          <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-700">
            <p className="font-medium">{error}</p>
            <Button variant="danger" onClick={reintentar}>
              Reintentar conexión
            </Button>
          </div>
        ) : !producto ? (
          <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500 sm:p-12">
            <Icon name="inventory_2" className="text-4xl! text-slate-300" />
            <p className="text-base font-medium">No encontramos este producto.</p>
            <Link to="/buscar" className="text-sm font-semibold text-brand-dark hover:underline">
              Ver todos los productos
            </Link>
          </div>
        ) : (
          <Detalle key={producto.id} producto={producto} relacionados={relacionados} />
        )}
      </main>

      <Footer />
    </div>
  );
}

function Detalle({
  producto: p,
  relacionados,
}: {
  producto: ProductoConCategoria;
  relacionados: ProductoConCategoria[];
}) {
  const { agregar } = useCart();
  const navigate = useNavigate();
  const [cantidad, setCantidad] = useState(1);
  const [agregado, setAgregado] = useState(false);

  const oferta = tieneOferta(p);
  const precio = precioFinal(p);
  const ahorro = p.precio - precio;
  const porcentaje = oferta && p.precio > 0 ? Math.round((ahorro / p.precio) * 100) : 0;

  const handleAgregar = () => {
    agregar(p.id, cantidad);
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1200);
  };

  const handleComprar = () => {
    agregar(p.id, cantidad);
    navigate('/carrito');
  };

  return (
    <>
      <nav aria-label="Ruta de navegación" className="min-w-0">
        <ol className="flex items-center gap-1 text-xs text-slate-500 sm:text-sm">
          <li className="shrink-0">
            <Link to="/" className="hover:text-brand-dark hover:underline">
              Inicio
            </Link>
          </li>
          {p.categoria_nombre && (
            <li className="flex shrink-0 items-center gap-1">
              <Icon name="chevron_right" className="text-base! text-slate-400" />
              <Link
                to={p.id_categoria ? `/buscar?categoria=${p.id_categoria}` : '/buscar'}
                className="hover:text-brand-dark hover:underline"
              >
                {p.categoria_nombre}
              </Link>
            </li>
          )}
          <li className="flex min-w-0 items-center gap-1">
            <Icon name="chevron_right" className="shrink-0 text-base! text-slate-400" />
            <span aria-current="page" className="truncate font-medium text-slate-900">
              {p.titulo}
            </span>
          </li>
        </ol>
      </nav>

      <section className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 md:items-start lg:gap-8">
        <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          {oferta && (
            <span className="absolute top-3 left-3 rounded bg-rose-600 px-2.5 py-1 text-xs font-bold text-white shadow-xs sm:text-sm">
              -{porcentaje}%
            </span>
          )}
          {p.imagen_url ? (
            <img
              src={p.imagen_url}
              alt={p.titulo}
              className="size-full object-contain"
              onError={(e) => {
                e.currentTarget.src = IMAGEN_FALLBACK;
              }}
            />
          ) : (
            <Icon name="image" className="text-6xl! text-slate-300" />
          )}
        </div>

        <div className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {p.marca_nombre && (
                <span className="text-xs font-bold tracking-[0.5px] text-brand-dark uppercase">
                  {p.marca_nombre}
                </span>
              )}
              {p.categoria_nombre && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {p.categoria_nombre}
                </span>
              )}
            </div>
            <h1 className="text-2xl leading-tight font-bold tracking-[-0.5px] text-slate-900 sm:text-3xl lg:text-4xl lg:tracking-[-0.9px]">
              {p.titulo}
            </h1>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-1">
              {oferta && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-400 line-through">{priceFormatter.format(p.precio)}</span>
                  <span className="rounded bg-rose-50 px-1.5 py-0.5 text-xs font-bold text-rose-600">
                    -{porcentaje}%
                  </span>
                </div>
              )}
              <span
                className={`text-3xl font-bold sm:text-4xl ${oferta ? 'text-brand-dark' : 'text-slate-900'}`}
              >
                {priceFormatter.format(precio)}
              </span>
              {oferta && (
                <span className="text-sm font-medium text-emerald-600">
                  Ahorras {priceFormatter.format(ahorro)}
                </span>
              )}
            </div>
  
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white sm:justify-start">
                <button
                  type="button"
                  aria-label="Disminuir cantidad"
                  disabled={cantidad <= 1}
                  onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                  className="flex size-11 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  <Icon name="remove" className="text-[20px]!" />
                </button>
                <span aria-live="polite" className="w-12 text-center text-sm font-semibold text-slate-900">
                  {cantidad}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar cantidad"
                  onClick={() => setCantidad((c) => c + 1)}
                  className="flex size-11 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-50"
                >
                  <Icon name="add" className="text-[20px]!" />
                </button>
              </div>
  
              <Button
                size="lg"
                variant={agregado ? 'success' : 'primary'}
                icon={agregado ? 'check' : 'shopping_bag'}
                onClick={handleAgregar}
                className="w-full sm:flex-1"
              >
                {agregado ? '¡Añadido!' : 'Añadir al carrito'}
              </Button>
              <Button size="lg" variant="dark" onClick={handleComprar} className="w-full sm:flex-1">
                Comprar ahora
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900 sm:text-xl">Descripción</h2>
        <p className="text-sm leading-relaxed whitespace-pre-line text-slate-600 sm:text-base">
          {p.descripcion?.trim() || 'Este producto aún no tiene descripción.'}
        </p>
      </section>

      {relacionados.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold tracking-[-0.3px] text-slate-900 sm:text-2xl">
            También te puede interesar
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relacionados.map((r) => {
              const rOferta = tieneOferta(r);
              return (
                <ProductCard
                  key={r.id}
                  id={r.id}
                  category={r.categoria_nombre ?? 'Sin categoría'}
                  brand={r.marca_nombre}
                  name={r.titulo}
                  price={precioFinal(r)}
                  originalPrice={rOferta ? r.precio : undefined}
                  imageUrl={r.imagen_url ?? undefined}
                  onAdd={() => agregar(r.id)}
                />
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

function SkeletonDetalle() {
  return (
    <div className="flex animate-pulse flex-col gap-8">
      <div className="h-4 w-56 rounded bg-slate-200" />
      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 md:items-start lg:gap-8">
        <div className="aspect-square w-full rounded-xl border border-slate-200 bg-white" />
        <div className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <div className="h-4 w-24 rounded bg-slate-200" />
            <div className="h-9 w-3/4 rounded bg-slate-200" />
          </div>
          <div className="flex flex-col gap-6">
            <div className="h-10 w-40 rounded bg-slate-200" />
            <div className="h-11 w-full rounded-md bg-slate-200" />
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="h-6 w-32 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-200" />
        <div className="h-4 w-5/6 rounded bg-slate-200" />
        <div className="h-4 w-2/3 rounded bg-slate-200" />
      </div>
    </div>
  );
}
