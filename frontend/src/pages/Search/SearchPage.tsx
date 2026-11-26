import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import { useCart } from '../../context/CartContext';
import { categoriasMock } from '../../data/landingMock';
import { getCategorias, getProductos } from '../../services/api';
import type { Categoria, ProductoConCategoria } from '../../types/database';

const POR_PAGINA = 6;

const ORDENES = [
  { id: 'relevancia', label: 'Relevancia' },
  { id: 'precio_desc', label: 'Precio: Mayor' },
  { id: 'precio_asc', label: 'Precio: Menor' },
] as const;
type Orden = (typeof ORDENES)[number]['id'];

const priceFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const tieneOferta = (p: ProductoConCategoria) =>
  Boolean(p.en_oferta) && p.precio_oferta !== null && p.precio_oferta < p.precio;
const precioFinal = (p: ProductoConCategoria) => (tieneOferta(p) ? p.precio_oferta! : p.precio);

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const [productos, setProductos] = useState<ProductoConCategoria[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const [prods, cats] = await Promise.all([
        getProductos(),
        getCategorias().catch(() => categoriasMock),
      ]);
      setProductos(prods);
      setCategorias(cats);
    } catch (err) {
      console.error('Error al cargar productos desde la API:', err);
      setError('No se pudieron cargar los productos desde la base de datos.');
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pt-4 pb-12 sm:px-6 lg:px-8">
        {cargando ? (
          <SkeletonBusqueda />
        ) : error ? (
          <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-700">
            <p className="font-medium">{error}</p>
            <Button variant="danger" onClick={cargar}>
              Reintentar conexión
            </Button>
          </div>
        ) : (
          // La key reinicia filtros locales y página cuando cambia la URL (?q=, ?categoria=).
          <Resultados key={searchParams.toString()} productos={productos} categorias={categorias} />
        )}
      </main>

      <Footer />
    </div>
  );
}

function Resultados({
  productos,
  categorias,
}: {
  productos: ProductoConCategoria[];
  categorias: Categoria[];
}) {
  const { agregar } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const [marcas, setMarcas] = useState<string[]>([]);
  const [precioMin, setPrecioMin] = useState('');
  const [precioMax, setPrecioMax] = useState('');
  const [orden, setOrden] = useState<Orden>('relevancia');
  const [pagina, setPagina] = useState(1);

  const q = (searchParams.get('q') ?? '').trim();
  const categoriaId = Number(searchParams.get('categoria')) || null;
  const subcategoriaId = Number(searchParams.get('subcategoria')) || null;

  const texto = q.toLowerCase();
  const base = texto
    ? productos.filter((p) =>
        [p.titulo, p.descripcion, p.marca_nombre, p.categoria_nombre].some((v) =>
          v?.toLowerCase().includes(texto)
        )
      )
    : productos;

  const enCategoria = base.filter(
    (p) =>
      (!categoriaId || p.id_categoria === categoriaId) &&
      (!subcategoriaId || p.id_subcategoria === subcategoriaId)
  );

  const min = precioMin === '' ? null : Number(precioMin);
  const max = precioMax === '' ? null : Number(precioMax);
  const filtrados = enCategoria.filter((p) => {
    const precio = precioFinal(p);
    return (
      (marcas.length === 0 || (p.marca_nombre && marcas.includes(p.marca_nombre))) &&
      (min === null || precio >= min) &&
      (max === null || precio <= max)
    );
  });

  const ordenados =
    orden === 'relevancia'
      ? filtrados
      : [...filtrados].sort((a, b) =>
          orden === 'precio_asc' ? precioFinal(a) - precioFinal(b) : precioFinal(b) - precioFinal(a)
        );

  const total = ordenados.length;
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const inicio = (paginaActual - 1) * POR_PAGINA;
  const visibles = ordenados.slice(inicio, inicio + POR_PAGINA);

  const conteoCategorias = categorias
    .map((c) => ({ ...c, count: base.filter((p) => p.id_categoria === c.id_categoria).length }))
    .filter((c) => c.count > 0 || c.id_categoria === categoriaId);

  const conteoMarcas = Object.entries(
    enCategoria.reduce<Record<string, number>>((acc, p) => {
      if (p.marca_nombre) acc[p.marca_nombre] = (acc[p.marca_nombre] ?? 0) + 1;
      return acc;
    }, {})
  ).sort(([a], [b]) => a.localeCompare(b));

  const subcategoria = subcategoriaId
    ? categorias.flatMap((c) => c.subcategorias ?? []).find((s) => s.id_subcategoria === subcategoriaId)
    : undefined;
  const categoria = categorias.find((c) => c.id_categoria === categoriaId);
  const titulo = subcategoria?.nombre ?? categoria?.nombre ?? (q ? `Resultados para “${q}”` : 'Todos los productos');

  const cambiarCategoria = (id: number) => {
    const next = new URLSearchParams(searchParams);
    next.delete('subcategoria');
    if (categoriaId === id) next.delete('categoria');
    else next.set('categoria', String(id));
    setSearchParams(next);
  };

  const alternarMarca = (marca: string) => {
    setMarcas((actual) => (actual.includes(marca) ? actual.filter((m) => m !== marca) : [...actual, marca]));
    setPagina(1);
  };

  const limpiar = () => {
    setMarcas([]);
    setPrecioMin('');
    setPrecioMax('');
    setPagina(1);
    if (categoriaId || subcategoriaId) {
      const next = new URLSearchParams(searchParams);
      next.delete('categoria');
      next.delete('subcategoria');
      setSearchParams(next);
    }
  };

  const etiquetaRango =
    min === null && max === null
      ? 'Todos'
      : `${min !== null ? priceFormatter.format(min).replace('.00', '') : '$0'} – ${
          max !== null ? priceFormatter.format(max).replace('.00', '') : 'más'
        }`;

  return (
    <>
      <div className="flex flex-col gap-1">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <h1 className="text-3xl leading-[1.22] font-bold tracking-[-0.9px] text-slate-900 sm:text-4xl">
              {titulo}
            </h1>
            <span className="pb-1 text-[13px] leading-[1.54] font-medium text-slate-400">
              ({total} {total === 1 ? 'resultado' : 'resultados'})
            </span>
          </div>
          <div className="h-px w-full bg-slate-200" />
        </div>

        <div className="flex items-center justify-end py-1">
          <OrdenSelector
            valor={orden}
            onChange={(o) => {
              setOrden(o);
              setPagina(1);
            }}
          />
        </div>
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="flex w-full shrink-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:w-71.5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm leading-[1.43] font-bold text-slate-900">Filtros</h2>
              <button
                type="button"
                onClick={limpiar}
                className="cursor-pointer text-[11px] font-bold tracking-[0.66px] text-brand-dark hover:underline"
              >
                Limpiar
              </button>
            </div>
            <div className="h-px w-full bg-slate-200" />
          </div>

          {conteoCategorias.length > 0 && (
            <>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-xs font-semibold text-slate-900">Categoría</legend>
                {conteoCategorias.map((c) => (
                  <Opcion
                    key={c.id_categoria}
                    label={c.nombre}
                    count={c.count}
                    checked={categoriaId === c.id_categoria}
                    resaltar
                    onChange={() => cambiarCategoria(c.id_categoria)}
                  />
                ))}
              </fieldset>
              <div className="h-px w-full bg-slate-200" />
            </>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900">Rango de Precio</span>
              <span className="text-[11px] font-bold tracking-[0.66px] text-brand-dark">{etiquetaRango}</span>
            </div>
            <div className="flex items-center gap-2">
              <CampoPrecio
                label="Precio mínimo"
                placeholder="Mín"
                value={precioMin}
                onChange={(v) => {
                  setPrecioMin(v);
                  setPagina(1);
                }}
              />
              <CampoPrecio
                label="Precio máximo"
                placeholder="Máx"
                value={precioMax}
                onChange={(v) => {
                  setPrecioMax(v);
                  setPagina(1);
                }}
              />
            </div>
          </div>

          {conteoMarcas.length > 0 && (
            <>
              <div className="h-px w-full bg-slate-200" />
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-xs font-semibold text-slate-900">Marca</legend>
                {conteoMarcas.map(([marca, count]) => (
                  <Opcion
                    key={marca}
                    label={marca}
                    count={count}
                    checked={marcas.includes(marca)}
                    onChange={() => alternarMarca(marca)}
                  />
                ))}
              </fieldset>
            </>
          )}
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-6">
          {visibles.length === 0 ? (
            <div className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              <Icon name="search_off" className="text-4xl! text-slate-300" />
              <p className="text-base font-medium">No encontramos productos con esos filtros.</p>
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visibles.map((p) => (
                <TarjetaResultado key={p.id} producto={p} onAdd={() => agregar(p.id)} />
              ))}
            </div>
          )}

          {total > 0 && (
            <nav
              aria-label="Paginación"
              className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
            >
              <p className="text-[13px] leading-[1.54] font-medium text-slate-600">
                Mostrando{' '}
                <strong className="font-bold text-slate-900">
                  {inicio + 1}–{inicio + visibles.length}
                </strong>{' '}
                de <strong className="font-bold text-slate-900">{total}</strong> productos
              </p>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={paginaActual === 1}
                  onClick={() => setPagina(paginaActual - 1)}
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 disabled:cursor-not-allowed disabled:text-slate-400"
                >
                  Anterior
                </button>
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === paginaActual ? 'page' : undefined}
                    onClick={() => setPagina(n)}
                    className={`flex size-8 cursor-pointer items-center justify-center rounded-md text-xs ${
                      n === paginaActual
                        ? 'bg-brand font-semibold text-white'
                        : 'bg-white font-medium text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={paginaActual === totalPaginas}
                  onClick={() => setPagina(paginaActual + 1)}
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 disabled:cursor-not-allowed disabled:text-slate-400"
                >
                  Siguiente
                </button>
              </div>
            </nav>
          )}
        </section>
      </div>
    </>
  );
}

function OrdenSelector({ valor, onChange }: { valor: Orden; onChange: (o: Orden) => void }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, [abierto]);

  const actual = ORDENES.find((o) => o.id === valor)!;

  return (
    <div ref={ref} className="relative flex items-center gap-2">
      <span className="text-xs font-semibold text-slate-400">Ordenar por:</span>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        onKeyDown={(e) => e.key === 'Escape' && setAbierto(false)}
        className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-white py-1.5 pr-2 pl-4 text-xs font-semibold text-slate-900"
      >
        {actual.label}
        <Icon name="expand_more" className="text-[14px]! text-slate-400" />
      </button>

      {abierto && (
        <ul
          role="listbox"
          className="absolute top-full right-0 z-20 mt-1 flex w-50 flex-col gap-0.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          {ORDENES.map((o) => {
            const activo = o.id === valor;
            return (
              <li key={o.id} role="option" aria-selected={activo}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(o.id);
                    setAbierto(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-[13px] ${
                    activo
                      ? 'bg-slate-100 font-semibold text-brand-dark'
                      : 'font-medium text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {o.label}
                  {activo && <Icon name="check" className="text-base!" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Opcion({
  label,
  count,
  checked,
  resaltar = false,
  onChange,
}: {
  label: string;
  count: number;
  checked: boolean;
  resaltar?: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2">
      <span className="flex items-center gap-2">
        <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
        <span
          className={`flex size-4 shrink-0 items-center justify-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40 ${
            checked ? 'border-brand-dark bg-brand-dark' : 'border-slate-300 bg-white'
          }`}
        >
          {checked && <Icon name="check" className="text-[14px]! font-bold text-white" />}
        </span>
        <span
          className={`text-[13px] leading-[1.54] ${
            checked && resaltar ? 'font-semibold text-brand-dark' : 'font-medium text-slate-600'
          }`}
        >
          {label}
        </span>
      </span>
      <span className="text-[11px] font-bold tracking-[0.66px] text-slate-400">{count}</span>
    </label>
  );
}

function CampoPrecio({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 focus-within:border-brand">
      <span className="text-xs text-slate-400">$</span>
      <input
        type="number"
        min={0}
        inputMode="numeric"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-0 bg-transparent text-[13px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
      />
    </label>
  );
}

function TarjetaResultado({ producto: p, onAdd }: { producto: ProductoConCategoria; onAdd: () => void }) {
  const [agregado, setAgregado] = useState(false);
  const oferta = tieneOferta(p);

  const handleAdd = () => {
    onAdd();
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1200);
  };

  return (
    <article className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-col gap-3">
        <Link
          to={`/producto/${p.id}`}
          className="relative flex h-44 items-center justify-center rounded-md bg-slate-50 p-3"
        >
          {oferta && (
            <span className="absolute top-2.5 left-2.5 rounded bg-rose-600 px-2 py-0.5 text-xs font-bold text-white shadow-xs">
              -{Math.round(((p.precio - p.precio_oferta!) / p.precio) * 100)}%
            </span>
          )}
          {p.imagen_url ? (
            <img src={p.imagen_url} alt={p.titulo} className="h-32 w-full object-cover" />
          ) : (
            <Icon name="image" className="text-4xl! text-slate-300" />
          )}
        </Link>
        <div className="flex flex-col gap-1">
          <Link to={`/producto/${p.id}`}>
            <h3 className="text-xl leading-[1.4] font-semibold text-slate-900 hover:underline">{p.titulo}</h3>
          </Link>
          {p.descripcion && (
            <p className="line-clamp-2 text-[13px] leading-[1.54] font-medium text-slate-600">{p.descripcion}</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-slate-200 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col">
            {oferta && (
              <span className="text-xs text-slate-400 line-through">{priceFormatter.format(p.precio)}</span>
            )}
            <span className={`text-2xl leading-[1.33] font-bold ${oferta ? 'text-brand-dark' : 'text-slate-900'}`}>
              {priceFormatter.format(precioFinal(p))}
            </span>
          </div>
          <Button
            variant={agregado ? 'success' : 'primary'}
            icon={agregado ? 'check' : 'shopping_bag'}
            onClick={handleAdd}
          >
            {agregado ? '¡Añadido!' : 'Añadir'}
          </Button>
        </div>
      </div>
    </article>
  );
}

function SkeletonBusqueda() {
  return (
    <div className="flex animate-pulse flex-col gap-4">
      <div className="h-11 w-72 rounded bg-slate-200" />
      <div className="h-px w-full bg-slate-200" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="h-120 w-full shrink-0 rounded-xl border border-slate-200 bg-white lg:w-71.5" />
        <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: POR_PAGINA }).map((_, i) => (
            <div key={i} className="flex h-94 flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
              <div className="h-44 w-full rounded-md bg-slate-100" />
              <div className="h-5 w-3/4 rounded bg-slate-100" />
              <div className="h-4 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
