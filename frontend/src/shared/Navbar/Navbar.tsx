import { useEffect, useRef, useState, type KeyboardEventHandler, type SubmitEventHandler } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Button from '../Button/Button';
import Icon from '../Icon/Icon';
import logo from '../../assets/landing/logo.png';
import avatar from '../../assets/landing/avatar.png';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { categoriasMock } from '../../data/landingMock';
import { getCategorias, getProductos } from '../../services/api';
import type { Categoria, ProductoConCategoria } from '../../types/database';

type Menu = 'categorias' | 'perfil' | null;

let categoriasCache: Categoria[] | null = null;
let productosCache: ProductoConCategoria[] | null = null;

// eslint-disable-next-line react-refresh/only-export-components
export function invalidarCacheNavbar() {
  productosCache = null;
}

export default function Navbar({ categorias: categoriasProp }: { categorias?: Categoria[] }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryUrl = searchParams.get('q') ?? '';
  const { user, abrirModal, cerrarSesion } = useAuth();
  const { totalItems } = useCart();
  const [categoriasInternas, setCategoriasInternas] = useState<Categoria[]>(categoriasCache ?? []);
  const [productos, setProductos] = useState<ProductoConCategoria[]>(productosCache ?? []);
  const [menu, setMenu] = useState<Menu>(null);
  const [busqueda, setBusqueda] = useState(queryUrl);
  const [busquedaMobileAbierta, setBusquedaMobileAbierta] = useState(Boolean(queryUrl));
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
  const [indiceActivo, setIndiceActivo] = useState(-1);
  const contenedor = useRef<HTMLElement>(null);
  const inputBusqueda = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBusqueda(queryUrl);
    if (queryUrl) setBusquedaMobileAbierta(true);
  }, [queryUrl]);

  useEffect(() => {
    if (productosCache !== null) return;
    let activo = true;
    getProductos()
      .then((data) => {
        productosCache = data;
        if (activo) setProductos(data);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  const categorias = categoriasProp ?? categoriasInternas;

  useEffect(() => {
    if (categoriasProp !== undefined || categoriasCache !== null) return;

    let activo = true;
    getCategorias()
      .then((data) => {
        categoriasCache = data;
        if (activo) setCategoriasInternas(data);
      })
      .catch((err) => {
        console.warn('No se pudo conectar para cargar categorías; usando mock de respaldo:', err);
        if (activo) setCategoriasInternas(categoriasMock);
      });

    return () => {
      activo = false;
    };
  }, [categoriasProp]);


  useEffect(() => {
    const fuera = (e: MouseEvent) => {
      if (!contenedor.current?.contains(e.target as Node)) {
        setMenu(null);
        setSugerenciasAbiertas(false);
        setIndiceActivo(-1);
      }
    };
    document.addEventListener('mousedown', fuera);
    return () => {
      document.removeEventListener('mousedown', fuera);
    };
  }, []);

  const alternar = (m: Exclude<Menu, null>) => setMenu((actual) => (actual === m ? null : m));

  const textoBusqueda = busqueda.trim().toLowerCase();
  const sugerencias = textoBusqueda
    ? productos
        .filter((p) =>
          [p.titulo, p.marca_nombre, p.categoria_nombre].some((v) => v?.toLowerCase().includes(textoBusqueda)),
        )
        .slice(0, 6)
    : [];
  const mostrarSugerencias = sugerenciasAbiertas && sugerencias.length > 0;
  const activo = mostrarSugerencias && indiceActivo >= 0 && indiceActivo < sugerencias.length ? indiceActivo : -1;

  const seleccionarSugerencia = (producto: ProductoConCategoria) => {
    setBusqueda(producto.titulo);
    setSugerenciasAbiertas(false);
    setIndiceActivo(-1);
    setMenu(null);
    navigate(`/search?q=${encodeURIComponent(producto.titulo)}`);
  };

  const buscar: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    const q = busqueda.trim();
    if (!q) return;
    setBusqueda(q);
    setMenu(null);
    setSugerenciasAbiertas(false);
    setIndiceActivo(-1);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const manejarTeclasBusqueda: KeyboardEventHandler<HTMLInputElement> = (e) => {
    if (e.key === 'ArrowDown') {
      if (sugerencias.length === 0) return;
      e.preventDefault();
      if (!sugerenciasAbiertas) {
        setSugerenciasAbiertas(true);
        setIndiceActivo(0);
      } else {
        setIndiceActivo((i) => (i + 1) % sugerencias.length);
      }
    } else if (e.key === 'ArrowUp') {
      if (!mostrarSugerencias) return;
      e.preventDefault();
      setIndiceActivo((i) => (i <= 0 ? sugerencias.length - 1 : i - 1));
    } else if (e.key === 'Enter' && activo >= 0) {
      e.preventDefault();
      seleccionarSugerencia(sugerencias[activo]);
    } else if (e.key === 'Escape') {
      if (mostrarSugerencias) {
        e.preventDefault();
        setSugerenciasAbiertas(false);
        setIndiceActivo(-1);
      } else if (busquedaMobileAbierta) {
        e.preventDefault();
        setBusquedaMobileAbierta(false);
      }
    }
  };

  return (
    <header
      ref={contenedor}
      className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur md:h-20 md:flex-nowrap md:justify-start md:gap-6 md:py-0 lg:gap-8 lg:px-8"
    >
      <div className="static flex items-center gap-2.5 sm:gap-6 md:relative">
        <Link to="/" className="flex items-center gap-2 sm:gap-3">
          <img src={logo} alt="" className="size-8 shrink-0 object-cover" />
          <span className="font-display text-lg leading-[1.2] font-bold tracking-[-0.5px] text-slate-900 sm:text-xl">
            Silex<span className="text-brand-dark">Tech</span>
          </span>
        </Link>

        <Button
          variant="dark"
          aria-expanded={menu === 'categorias'}
          onClick={() => alternar('categorias')}
          className="gap-1.5 px-3 sm:gap-2 sm:px-4"
        >
          <Icon name="grid_view" className="text-base! text-white" />
          <span className="hidden tracking-[0.35px] sm:inline">Categorías</span>
          <Icon name={menu === 'categorias' ? 'expand_less' : 'expand_more'} className="text-base! text-slate-300" />
        </Button>

        {menu === 'categorias' && (
          <div className="absolute inset-x-4 top-full z-30 mt-2 grid max-h-[75vh] grid-cols-1 gap-5 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-2xl sm:grid-cols-2 md:inset-x-auto md:left-0 md:max-h-none md:w-150 md:grid-cols-3 md:gap-6 md:overflow-visible md:p-6 lg:w-180">
            {categorias.length === 0 && (
              <p className="col-span-full text-center text-sm text-slate-400 py-4">Sin categorías disponibles</p>
            )}
            {categorias.map((c) => (
              <div key={c.id_categoria} className="flex flex-col gap-2">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                  <Icon name={c.icono || 'grid_view'} className="text-lg! text-brand-dark" />
                  <Link
                    to={`/buscar?categoria=${c.id_categoria}`}
                    onClick={() => setMenu(null)}
                    className="text-sm font-bold text-slate-900 transition-colors hover:text-brand"
                  >
                    {c.nombre}
                  </Link>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  {c.subcategorias && c.subcategorias.length > 0 ? (
                    c.subcategorias.map((s) => (
                      <Link
                        key={s.id_subcategoria}
                        to={`/buscar?subcategoria=${s.id_subcategoria}`}
                        onClick={() => setMenu(null)}
                        className="text-xs font-medium text-slate-600 transition-colors hover:text-brand"
                      >
                        {s.nombre}
                      </Link>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">Sin subcategorías</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        id="navbar-search-form"
        role="search"
        onSubmit={buscar}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setSugerenciasAbiertas(false);
            setIndiceActivo(-1);
          }
        }}
        className={`relative order-last w-full items-center gap-2.5 rounded-md bg-slate-100 px-3.5 py-2 md:order-none md:flex md:w-auto md:flex-1 ${
          busquedaMobileAbierta ? 'flex' : 'hidden'
        }`}
      >
        <button type="submit" aria-label="Buscar" className="flex cursor-pointer items-center text-slate-400 hover:text-brand">
          <Icon name="search" className="text-xl!" />
        </button>
        <input
          ref={inputBusqueda}
          type="search"
          role="combobox"
          aria-label="Buscar productos"
          aria-autocomplete="list"
          aria-expanded={mostrarSugerencias}
          aria-controls="navbar-search-suggestions"
          aria-activedescendant={activo >= 0 ? `navbar-suggestion-${activo}` : undefined}
          value={busqueda}
          onFocus={() => setSugerenciasAbiertas(true)}
          onChange={(e) => {
            setBusqueda(e.target.value);
            setSugerenciasAbiertas(true);
            setIndiceActivo(-1);
          }}
          onKeyDown={manejarTeclasBusqueda}
          placeholder="Buscar tarjetas gráficas, procesadores, monitores, SSDs..."
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />

        {mostrarSugerencias && (
          <ul
            id="navbar-search-suggestions"
            role="listbox"
            className="absolute inset-x-0 top-full z-30 mt-2 flex flex-col rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
          >
            {sugerencias.map((producto, i) => (
              <li
                key={producto.id}
                id={`navbar-suggestion-${i}`}
                role="option"
                aria-selected={i === activo}
                onMouseEnter={() => setIndiceActivo(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => seleccionarSugerencia(producto)}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-sm ${
                  i === activo ? 'bg-slate-100 text-brand-dark' : 'text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="truncate font-medium">{producto.titulo}</span>
                {producto.categoria_nombre && (
                  <span className="shrink-0 text-xs text-slate-400">{producto.categoria_nombre}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="relative flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          aria-label={busquedaMobileAbierta ? 'Cerrar búsqueda' : 'Abrir búsqueda'}
          aria-expanded={busquedaMobileAbierta}
          aria-controls="navbar-search-form"
          onClick={() => {
            setMenu(null);
            setBusquedaMobileAbierta((abierta) => {
              if (!abierta) requestAnimationFrame(() => inputBusqueda.current?.focus());
              return !abierta;
            });
          }}
          className="flex cursor-pointer items-center justify-center rounded-md p-1 text-slate-700 hover:bg-slate-100 md:hidden"
        >
          <Icon name={busquedaMobileAbierta ? 'close' : 'search'} className="text-xl!" />
        </button>

        <Link to="/carrito" aria-label="Carrito" className="relative size-6">
          <Icon name="shopping_cart" className="absolute top-0 left-0 text-slate-700" />
          <span className="absolute -top-1 left-3.5 flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] leading-[1.2] font-bold text-white">
            {totalItems}
          </span>
        </Link>

        <div className="hidden h-6 w-px shrink-0 bg-slate-200 sm:block" />

        {user ? (
          <>
            <button
              type="button"
              aria-expanded={menu === 'perfil'}
              onClick={() => alternar('perfil')}
              className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900"
            >
              <img
                src={avatar}
                alt=""
                className="size-8 shrink-0 rounded-full border border-slate-200 object-cover"
              />
              <span className="hidden lg:inline">
                {user.nombre} {user.apellido}
              </span>
              <Icon name="expand_more" className="text-base! text-slate-500" />
            </button>

            {menu === 'perfil' && (
              <div className="absolute top-full right-0 mt-2 flex w-52 flex-col rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                <Link
                  to="/perfil"
                  onClick={() => setMenu(null)}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-900 hover:bg-slate-100"
                >
                  <Icon name="person" className="text-[18px]!" /> Mi perfil
                </Link>
                {user.rol === 'admin' && (
                  <Link
                    to="/inventario"
                    onClick={() => setMenu(null)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-slate-100"
                  >
                    <Icon name="inventory_2" className="text-[18px]!" /> Panel Admin
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    cerrarSesion();
                    setMenu(null);
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-900 hover:bg-slate-100"
                >
                  <Icon name="logout" className="text-[18px]!" /> Cerrar sesión
                </button>
              </div>
            )}
          </>
        ) : (
          <Button
            icon="login"
            onClick={() => abrirModal('login')}
            className="gap-1.5 px-3 text-xs whitespace-nowrap sm:gap-2 sm:px-4 sm:text-sm"
          >
            Iniciar sesión
          </Button>
        )}
      </div>
    </header>
  );
}
