import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../../components/ProductCard/ProductCard';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import { priceFormatter } from '../../shared/priceFormatter';
import { useCart } from '../../context/CartContext';
import { categoriasMock } from '../../data/landingMock';
import { buscarProductos, getCategorias, type OrdenBusqueda, type ResultadoBusqueda } from '../../services/api';
import type { Categoria, ProductoConCategoria } from '../../types/database';

const POR_PAGINA = 6;
const ESPERA_PRECIO_MS = 400;

const ORDENES: readonly { id: OrdenBusqueda; label: string }[] = [
  { id: 'relevancia', label: 'Relevancia' },
  { id: 'precio_desc', label: 'Precio: Mayor' },
  { id: 'precio_asc', label: 'Precio: Menor' },
];
type Orden = OrdenBusqueda;

const tieneOferta = (p: ProductoConCategoria) =>
  Boolean(p.en_oferta) && p.precio_oferta !== null && p.precio_oferta < p.precio;
const precioFinal = (p: ProductoConCategoria) => (tieneOferta(p) ? p.precio_oferta! : p.precio);

// Mismas reglas que valida el backend: un valor inválido en la URL se ignora en vez de provocar un 400.
const PRECIO_VALIDO = /^\d{1,8}(\.\d{1,2})?$/;
const leerEntero = (valor: string | null) => (valor && /^[1-9]\d{0,9}$/.test(valor) ? Number(valor) : null);
const leerPrecio = (valor: string | null) => (valor && PRECIO_VALIDO.test(valor) ? valor : '');

/** Todos los filtros viven en la URL: se pueden compartir, recargar y navegar con atrás/adelante. */
function leerFiltros(params: URLSearchParams) {
  const orden = params.get('orden');
  return {
    q: (params.get('q') ?? '').trim(),
    categoria: leerEntero(params.get('categoria')),
    subcategoria: leerEntero(params.get('subcategoria')),
    marcas: [
      ...new Set(
        (params.get('marcas') ?? '')
          .split(',')
          .map(leerEntero)
          .filter((id): id is number => id !== null)
      ),
    ],
    precioMin: leerPrecio(params.get('precio_min')),
    precioMax: leerPrecio(params.get('precio_max')),
    orden: ORDENES.find((o) => o.id === orden)?.id ?? 'relevancia',
    pagina: leerEntero(params.get('pagina')) ?? 1,
  };
}
type Filtros = ReturnType<typeof leerFiltros>;
type CambiosUrl = Record<string, string | null>;
type Actualizar = (cambios: CambiosUrl, opciones?: { mantenerPagina?: boolean; replace?: boolean }) => void;

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [resultado, setResultado] = useState<ResultadoBusqueda | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const clave = searchParams.toString();
  const filtros = useMemo(() => leerFiltros(new URLSearchParams(clave)), [clave]);

  // Solo para nombres (título y subcategorías); los conteos vienen del backend.
  useEffect(() => {
    getCategorias()
      .catch(() => categoriasMock)
      .then(setCategorias);
  }, []);

  useEffect(() => {
    // Cancela la petición anterior si los filtros cambian antes de que responda.
    const controller = new AbortController();
    setCargando(true);
    setError(null);

    buscarProductos(
      {
        ...filtros,
        precioMin: filtros.precioMin ? Number(filtros.precioMin) : null,
        precioMax: filtros.precioMax ? Number(filtros.precioMax) : null,
        limite: POR_PAGINA,
      },
      { signal: controller.signal }
    )
      .then((r) => {
        setResultado(r);
        setCargando(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Error al buscar productos:', err);
        setError('No se pudieron cargar los productos desde la base de datos.');
        setCargando(false);
      });

    return () => controller.abort();
  }, [filtros, intento]);

  const actualizar = useCallback<Actualizar>(
    (cambios, { mantenerPagina = false, replace = false } = {}) => {
      setSearchParams(
        (actual) => {
          const next = new URLSearchParams(actual);
          for (const [clave, valor] of Object.entries(cambios)) {
            if (valor) next.set(clave, valor);
            else next.delete(clave);
          }
          // Cualquier cambio de filtro vuelve a la primera página.
          if (!mantenerPagina) next.delete('pagina');
          return next;
        },
        { replace }
      );
    },
    [setSearchParams]
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 pt-4 pb-12 sm:px-6 lg:px-8">
        {error ? (
          <div className="flex w-full flex-col items-center justify-center gap-3 rounded-xl border border-rose-200 bg-rose-50 p-8 text-center text-rose-700">
            <p className="font-medium">{error}</p>
            <Button variant="danger" onClick={() => setIntento((n) => n + 1)}>
              Reintentar conexión
            </Button>
          </div>
        ) : !resultado ? (
          <SkeletonBusqueda />
        ) : (
          <Resultados
            resultado={resultado}
            actualizando={cargando}
            categorias={categorias}
            filtros={filtros}
            actualizar={actualizar}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}

function Resultados({
  resultado,
  actualizando,
  categorias,
  filtros,
  actualizar,
}: {
  resultado: ResultadoBusqueda;
  actualizando: boolean;
  categorias: Categoria[];
  filtros: Filtros;
  actualizar: Actualizar;
}) {
  const { agregar } = useCart();
  const { q, categoria: categoriaId, subcategoria: subcategoriaId, marcas, precioMin, precioMax, orden } = filtros;
  const { items, total, pagina: paginaActual, limite, totalPaginas, facetas } = resultado;
  const inicio = (paginaActual - 1) * limite;

  const subcategoria = subcategoriaId
    ? categorias.flatMap((c) => c.subcategorias ?? []).find((s) => s.id_subcategoria === subcategoriaId)
    : undefined;
  const categoria = categorias.find((c) => c.id_categoria === categoriaId);
  // Si hay búsqueda por texto, el título la refleja aunque se active un filtro de categoría.
  const titulo = q
    ? `Resultados para “${q}”`
    : (subcategoria?.nombre ?? categoria?.nombre ?? 'Todos los productos');

  // La categoría elegida se sigue mostrando (para poder desmarcarla) aunque ya no tenga resultados.
  const opcionesCategoria =
    categoriaId && !facetas.categorias.some((c) => c.id_categoria === categoriaId)
      ? [...facetas.categorias, { id_categoria: categoriaId, nombre: categoria?.nombre ?? 'Categoría', count: 0 }]
      : facetas.categorias;

  const cambiarCategoria = (id: number) => {
    // Las marcas disponibles dependen de la categoría, así que su selección se reinicia.
    actualizar({ categoria: categoriaId === id ? null : String(id), subcategoria: null, marcas: null });
  };

  const alternarMarca = (id: number) => {
    const siguientes = marcas.includes(id) ? marcas.filter((m) => m !== id) : [...marcas, id];
    actualizar({ marcas: siguientes.length ? siguientes.join(',') : null });
  };

  const limpiar = () => {
    actualizar({ categoria: null, subcategoria: null, marcas: null, precio_min: null, precio_max: null });
  };

  const etiquetaRango =
    !precioMin && !precioMax
      ? 'Todos'
      : `${precioMin ? priceFormatter.format(Number(precioMin)).replace('.00', '') : 'S/. 0'} – ${
          precioMax ? priceFormatter.format(Number(precioMax)).replace('.00', '') : 'más'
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
            onChange={(o) => actualizar({ orden: o === 'relevancia' ? null : o })}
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

          {opcionesCategoria.length > 0 && (
            <>
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-xs font-semibold text-slate-900">Categoría</legend>
                {opcionesCategoria.map((c) => (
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
            <FiltroPrecio
              min={precioMin}
              max={precioMax}
              onChange={(min, max) => actualizar({ precio_min: min, precio_max: max }, { replace: true })}
            />
          </div>

          {facetas.marcas.length > 0 && (
            <>
              <div className="h-px w-full bg-slate-200" />
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1.5 text-xs font-semibold text-slate-900">Marca</legend>
                {facetas.marcas.map((m) => (
                  <Opcion
                    key={m.id_marca}
                    label={m.nombre}
                    count={m.count}
                    checked={marcas.includes(m.id_marca)}
                    onChange={() => alternarMarca(m.id_marca)}
                  />
                ))}
              </fieldset>
            </>
          )}
        </aside>

        <section
          aria-busy={actualizando}
          className={`flex min-w-0 flex-1 flex-col gap-6 transition-opacity ${actualizando ? 'opacity-60' : ''}`}
        >
          {items.length === 0 ? (
            <div className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
              <Icon name="search_off" className="text-4xl! text-slate-300" />
              <p className="text-base font-medium">No encontramos productos con esos filtros.</p>
            </div>
          ) : (
            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((p) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  category={p.categoria_nombre ?? 'Sin categoría'}
                  brand={p.marca_nombre}
                  name={p.titulo}
                  price={precioFinal(p)}
                  originalPrice={tieneOferta(p) ? p.precio : undefined}
                  imageUrl={p.imagen_url ?? undefined}
                  onAdd={() => agregar(p.id)}
                />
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
                  {inicio + 1}–{inicio + items.length}
                </strong>{' '}
                de <strong className="font-bold text-slate-900">{total}</strong> productos
              </p>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  disabled={paginaActual === 1}
                  onClick={() => irAPagina(paginaActual - 1)}
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 disabled:cursor-not-allowed disabled:text-slate-400"
                >
                  Anterior
                </button>
                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-current={n === paginaActual ? 'page' : undefined}
                    onClick={() => irAPagina(n)}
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
                  onClick={() => irAPagina(paginaActual + 1)}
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

  function irAPagina(n: number) {
    actualizar({ pagina: n > 1 ? String(n) : null }, { mantenerPagina: true });
  }
}


function FiltroPrecio({
  min,
  max,
  onChange,
}: {
  min: string;
  max: string;
  onChange: (min: string | null, max: string | null) => void;
}) {
  const [minTexto, setMinTexto] = useState(min);
  const [maxTexto, setMaxTexto] = useState(max);
  const [aplicados, setAplicados] = useState({ min, max });
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  if (aplicados.min !== min || aplicados.max !== max) {
    setAplicados({ min, max });
    setMinTexto(min);
    setMaxTexto(max);
  }

  useEffect(() => {
    if (minTexto === min && maxTexto === max) return;
    const id = setTimeout(() => {
      const limpio = (v: string) => (PRECIO_VALIDO.test(v) ? v : null);
      onChangeRef.current(limpio(minTexto), limpio(maxTexto));
    }, ESPERA_PRECIO_MS);
    return () => clearTimeout(id);
  }, [minTexto, maxTexto, min, max]);

  return (
    <div className="flex items-center gap-2">
      <CampoPrecio label="Precio mínimo" placeholder="Mín" value={minTexto} onChange={setMinTexto} />
      <CampoPrecio label="Precio máximo" placeholder="Máx" value={maxTexto} onChange={setMaxTexto} />
    </div>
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
      <span className="text-xs text-slate-400">S/.</span>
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
