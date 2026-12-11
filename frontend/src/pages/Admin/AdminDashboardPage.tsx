import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ImageUploadField from '../../components/ImageUploadField/ImageUploadField';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Input from '../../shared/Input/Input';
import Navbar, { invalidarCacheNavbar } from '../../shared/Navbar/Navbar';
import Spinner from '../../shared/Spinner/Spinner';
import ToastStack, { type ToastItem } from '../../shared/Toast/Toast';
import { useAuth } from '../../context/AuthContext';
import { priceFormatter } from '../../shared/priceFormatter';
import {
  actualizarBanner,
  actualizarProducto,
  actualizarRolUsuario,
  crearBanner,
  eliminarBanner,
  eliminarProducto,
  getBannersAdmin,
  getProductosAdmin,
  getUsuariosAdmin,
  reponerStockProducto,
} from '../../services/api';
import type { Banner, ProductoConCategoria, Usuario } from '../../types/database';

type TabAdmin = 'productos' | 'carrusel' | 'usuarios';
type FiltroProductos = 'todos' | 'activos' | 'ofertas' | 'sin_stock' | 'ocultos';

function tieneOfertaValida(p: ProductoConCategoria): boolean {
  return Boolean(p.en_oferta) && p.precio_oferta !== null && p.precio_oferta < p.precio;
}

export default function AdminDashboardPage() {
  const { user: adminActual } = useAuth();
  const [tab, setTab] = useState<TabAdmin>('productos');
  const [productos, setProductos] = useState<ProductoConCategoria[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [busquedaUsuario, setBusquedaUsuario] = useState('');
  const [ocupadoUsuarioId, setOcupadoUsuarioId] = useState<number | null>(null);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroProductos>('activos');

  // Stock rápido por id de producto
  const [cantidadesReponer, setCantidadesReponer] = useState<Record<number, string>>({});
  const [ocupadoId, setOcupadoId] = useState<number | null>(null);

  // Formulario de banner (crear o editar)
  const [bannerEditandoId, setBannerEditandoId] = useState<number | null>(null);
  const [bannerTitulo, setBannerTitulo] = useState('');
  const [bannerImagen, setBannerImagen] = useState('');
  const [bannerEnlace, setBannerEnlace] = useState('');
  const [bannerOrden, setBannerOrden] = useState('0');
  const [bannerActivo, setBannerActivo] = useState(true);
  const [guardandoBanner, setGuardandoBanner] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextToastId = useRef(1);

  const notificar = useCallback((message: string, variant: 'success' | 'error' = 'success') => {
    const id = nextToastId.current++;
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    try {
      const [prods, bans, users] = await Promise.all([
        getProductosAdmin(),
        getBannersAdmin(),
        getUsuariosAdmin(),
      ]);
      setProductos(prods);
      setBanners(bans);
      setUsuarios(users);
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'No se pudieron cargar los datos del panel', 'error');
    } finally {
      setCargando(false);
    }
  }, [notificar]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  // --- Acciones de productos ---

  const reponer = async (producto: ProductoConCategoria) => {
    const raw = cantidadesReponer[producto.id] ?? '5';
    const cantidad = Number(raw);
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      notificar('Ingresa un número entero mayor a 0 para reponer stock', 'error');
      return;
    }

    setOcupadoId(producto.id);
    try {
      const res = await reponerStockProducto(producto.id, cantidad);
      setProductos((prev) => prev.map((p) => (p.id === producto.id ? { ...p, stock: res.stock } : p)));
      setCantidadesReponer((prev) => ({ ...prev, [producto.id]: '' }));
      invalidarCacheNavbar();
      notificar(`Stock actualizado: ${producto.titulo} ahora tiene ${res.stock} uds.`);
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al reponer stock', 'error');
    } finally {
      setOcupadoId(null);
    }
  };

  const toggleRemoverORestaurar = async (producto: ProductoConCategoria) => {
    const estaActivo = producto.activo !== false;
    if (estaActivo && !window.confirm(`¿Remover "${producto.titulo}" del catálogo público?`)) {
      return;
    }

    setOcupadoId(producto.id);
    try {
      if (estaActivo) {
        await eliminarProducto(producto.id);
        setProductos((prev) =>
          prev.map((p) => (p.id === producto.id ? { ...p, activo: false, en_carrusel: false } : p))
        );
        notificar(`"${producto.titulo}" removido del catálogo`);
      } else {
        const actualizado = await actualizarProducto(producto.id, { activo: true });
        setProductos((prev) => prev.map((p) => (p.id === producto.id ? actualizado : p)));
        notificar(`"${producto.titulo}" restaurado en el catálogo`);
      }
      invalidarCacheNavbar();
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al actualizar estado del producto', 'error');
    } finally {
      setOcupadoId(null);
    }
  };

  const toggleCarruselProducto = async (producto: ProductoConCategoria) => {
    if (!tieneOfertaValida(producto)) {
      notificar('Solo los productos con oferta válida pueden mostrarse en el carrusel', 'error');
      return;
    }
    setOcupadoId(producto.id);
    try {
      const actualizado = await actualizarProducto(producto.id, {
        en_carrusel: !producto.en_carrusel,
      });
      setProductos((prev) => prev.map((p) => (p.id === producto.id ? actualizado : p)));
      notificar(
        actualizado.en_carrusel
          ? `"${producto.titulo}" agregado al carrusel`
          : `"${producto.titulo}" quitado del carrusel`
      );
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al actualizar carrusel', 'error');
    } finally {
      setOcupadoId(null);
    }
  };

  const cambiarOrdenCarruselProducto = async (producto: ProductoConCategoria, nuevoOrden: number) => {
    if (!Number.isInteger(nuevoOrden) || nuevoOrden < 0) return;
    setOcupadoId(producto.id);
    try {
      const actualizado = await actualizarProducto(producto.id, { orden_carrusel: nuevoOrden });
      setProductos((prev) => prev.map((p) => (p.id === producto.id ? actualizado : p)));
      notificar('Orden del carrusel actualizado');
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al cambiar orden', 'error');
    } finally {
      setOcupadoId(null);
    }
  };

  // --- Acciones de banners ---

  const limpiarFormBanner = () => {
    setBannerEditandoId(null);
    setBannerTitulo('');
    setBannerImagen('');
    setBannerEnlace('');
    setBannerOrden('0');
    setBannerActivo(true);
  };

  const editarBanner = (b: Banner) => {
    setBannerEditandoId(b.id);
    setBannerTitulo(b.titulo);
    setBannerImagen(b.imagen);
    setBannerEnlace(b.enlace ?? '');
    setBannerOrden(String(b.orden));
    setBannerActivo(b.activo);
  };

  const guardarBanner = async (e: FormEvent) => {
    e.preventDefault();
    if (!bannerTitulo.trim() || !bannerImagen.trim()) {
      notificar('El título y la imagen del banner son obligatorios', 'error');
      return;
    }

    setGuardandoBanner(true);
    try {
      const payload = {
        titulo: bannerTitulo.trim(),
        imagen: bannerImagen.trim(),
        enlace: bannerEnlace.trim() || null,
        orden: Number(bannerOrden) || 0,
        activo: bannerActivo,
      };

      if (bannerEditandoId) {
        const actualizado = await actualizarBanner(bannerEditandoId, payload);
        setBanners((prev) =>
          prev.map((b) => (b.id === bannerEditandoId ? actualizado : b)).sort((a, b) => a.orden - b.orden || a.id - b.id)
        );
        notificar('Banner actualizado');
      } else {
        const creado = await crearBanner(payload);
        setBanners((prev) => [...prev, creado].sort((a, b) => a.orden - b.orden || a.id - b.id));
        notificar('Banner creado');
      }
      limpiarFormBanner();
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'No se pudo guardar el banner', 'error');
    } finally {
      setGuardandoBanner(false);
    }
  };

  const toggleBannerActivo = async (b: Banner) => {
    try {
      const actualizado = await actualizarBanner(b.id, { activo: !b.activo });
      setBanners((prev) => prev.map((item) => (item.id === b.id ? actualizado : item)));
      notificar(actualizado.activo ? 'Banner activado en el carrusel' : 'Banner ocultado del carrusel');
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al actualizar banner', 'error');
    }
  };

  const borrarBanner = async (b: Banner) => {
    if (!window.confirm(`¿Eliminar el banner "${b.titulo}"?`)) return;
    try {
      await eliminarBanner(b.id);
      setBanners((prev) => prev.filter((item) => item.id !== b.id));
      if (bannerEditandoId === b.id) limpiarFormBanner();
      notificar('Banner eliminado');
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'Error al eliminar banner', 'error');
    }
  };

  // --- Acciones de usuarios ---

  const cambiarRolUsuario = async (u: Usuario) => {
    const nuevoRol = u.rol === 'admin' ? 'cliente' : 'admin';
    const accion = nuevoRol === 'admin' ? 'otorgar permisos de administrador a' : 'quitar permisos de administrador a';
    if (!window.confirm(`¿Seguro que deseas ${accion} ${u.nombre} (${u.email})?`)) return;

    setOcupadoUsuarioId(u.id_usuario);
    try {
      const actualizado = await actualizarRolUsuario(u.id_usuario, nuevoRol);
      setUsuarios((prev) =>
        prev
          .map((item) => (item.id_usuario === u.id_usuario ? actualizado : item))
          .sort((a, b) => Number(b.rol === 'admin') - Number(a.rol === 'admin') || a.id_usuario - b.id_usuario)
      );
      notificar(
        nuevoRol === 'admin'
          ? `${u.email} ahora es administrador`
          : `${u.email} ahora es cliente`
      );
    } catch (err) {
      notificar(err instanceof Error ? err.message : 'No se pudo actualizar el rol', 'error');
    } finally {
      setOcupadoUsuarioId(null);
    }
  };

  // --- Derivados ---

  const productosActivos = productos.filter((p) => p.activo !== false);
  const productosEnOfertaActivos = productosActivos.filter(tieneOfertaValida);
  const sinStockCount = productosActivos.filter((p) => (p.stock ?? 0) === 0).length;
  const slidesCarruselCount =
    banners.filter((b) => b.activo).length + productosEnOfertaActivos.filter((p) => p.en_carrusel).length;

  const termino = busqueda.trim().toLowerCase();
  const productosFiltrados = productos.filter((p) => {
    if (filtro === 'activos' && p.activo === false) return false;
    if (filtro === 'ocultos' && p.activo !== false) return false;
    if (filtro === 'ofertas' && (p.activo === false || !tieneOfertaValida(p))) return false;
    if (filtro === 'sin_stock' && (p.activo === false || (p.stock ?? 0) > 0)) return false;

    if (!termino) return true;
    return [p.titulo, p.categoria_nombre, p.marca_nombre].some((v) => v?.toLowerCase().includes(termino));
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Encabezado */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Panel de Administración</h1>
            <p className="text-sm text-slate-600">
              Gestiona productos, stock, ofertas y el contenido del carrusel principal.
            </p>
          </div>

          <Link to="/inventario/nuevo">
            <Button icon="add">Nuevo producto</Button>
          </Link>
        </div>

        {/* Resumen rápido */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Productos activos</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{productosActivos.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">En oferta</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{productosEnOfertaActivos.length}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Sin stock</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{sinStockCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Slides en carrusel</p>
            <p className="mt-1 text-2xl font-bold text-brand-dark">{slidesCarruselCount}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setTab('productos')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'productos'
                ? 'border-brand text-brand-dark'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Icon name="inventory_2" className="text-lg!" />
            Productos y Ofertas
          </button>
          <button
            type="button"
            onClick={() => setTab('carrusel')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'carrusel'
                ? 'border-brand text-brand-dark'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Icon name="view_carousel" className="text-lg!" />
            Carrusel (Banners y Ofertas)
          </button>
          <button
            type="button"
            onClick={() => setTab('usuarios')}
            className={`flex cursor-pointer items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'usuarios'
                ? 'border-brand text-brand-dark'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Icon name="group" className="text-lg!" />
            Usuarios ({usuarios.filter((u) => u.rol === 'admin').length} admins)
          </button>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
            <Spinner />
          </div>
        ) : tab === 'productos' ? (
          <section className="flex flex-col gap-4">
            {/* Barra de búsqueda y filtros */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center md:justify-between">
              <Input
                icon="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por nombre, categoría o marca..."
                containerClassName="w-full md:max-w-sm"
              />

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['activos', 'Activos'],
                    ['ofertas', 'En oferta'],
                    ['sin_stock', 'Sin stock'],
                    ['ocultos', 'Removidos'],
                    ['todos', 'Todos'],
                  ] as [FiltroProductos, string][]
                ).map(([clave, etiqueta]) => (
                  <button
                    key={clave}
                    type="button"
                    onClick={() => setFiltro(clave)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      filtro === clave
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {etiqueta}
                  </button>
                ))}
              </div>
            </div>

            {/* Lista de productos */}
            {productosFiltrados.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                No hay productos que coincidan con el filtro seleccionado.
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {productosFiltrados.map((p) => {
                  const ofertaValida = tieneOfertaValida(p);
                  const estaActivo = p.activo !== false;
                  const ocupado = ocupadoId === p.id;

                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col gap-4 rounded-xl border bg-white p-4 transition-colors lg:flex-row lg:items-center lg:justify-between ${
                        estaActivo ? 'border-slate-200' : 'border-slate-200 bg-slate-50/70 opacity-75'
                      }`}
                    >
                      {/* Info básica */}
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                          {p.imagen_url ? (
                            <img src={p.imagen_url} alt={p.titulo} className="size-full object-contain p-1" />
                          ) : (
                            <Icon name="image" className="text-2xl! text-slate-300" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-sm font-bold text-slate-900">{p.titulo}</h3>
                            {!estaActivo && (
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                Removido
                              </span>
                            )}
                            {ofertaValida && (
                              <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
                                Oferta
                              </span>
                            )}
                            {p.en_carrusel && ofertaValida && estaActivo && (
                              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                                En carrusel
                              </span>
                            )}
                          </div>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {p.categoria_nombre ?? 'Sin categoría'}
                            {p.marca_nombre ? ` · ${p.marca_nombre}` : ''}
                          </p>

                          <div className="mt-1 flex flex-wrap items-baseline gap-2">
                            {ofertaValida ? (
                              <>
                                <span className="text-sm font-bold text-rose-600">
                                  {priceFormatter.format(p.precio_oferta!)}
                                </span>
                                <span className="text-xs text-slate-400 line-through">
                                  {priceFormatter.format(p.precio)}
                                </span>
                              </>
                            ) : (
                              <span className="text-sm font-bold text-slate-900">
                                {priceFormatter.format(p.precio)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Reponer stock */}
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0">
                        <span
                          className={`rounded-md px-2.5 py-1 text-xs font-bold ${
                            (p.stock ?? 0) === 0
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          Stock: {p.stock ?? 0}
                        </span>

                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            aria-label={`Cantidad a reponer para ${p.titulo}`}
                            value={cantidadesReponer[p.id] ?? ''}
                            onChange={(e) =>
                              setCantidadesReponer((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="+5"
                            className="h-8 w-16 rounded-md border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:border-brand focus:bg-white"
                          />
                          <Button
                            size="sm"
                            variant="secondary"
                            icon="add_box"
                            disabled={ocupado}
                            onClick={() => reponer(p)}
                          >
                            Reponer
                          </Button>
                        </div>

                        {estaActivo && ofertaValida && (
                          <Button
                            size="sm"
                            variant={p.en_carrusel ? 'primary' : 'outline'}
                            icon="view_carousel"
                            disabled={ocupado}
                            onClick={() => toggleCarruselProducto(p)}
                          >
                            {p.en_carrusel ? 'En carrusel' : 'Carrusel'}
                          </Button>
                        )}

                        <Link to={`/inventario/${p.id}/editar`}>
                          <Button size="sm" variant="outline" icon="edit">
                            Editar
                          </Button>
                        </Link>

                        <Button
                          size="sm"
                          variant={estaActivo ? 'danger' : 'success'}
                          icon={estaActivo ? 'delete' : 'restore'}
                          disabled={ocupado}
                          onClick={() => toggleRemoverORestaurar(p)}
                        >
                          {estaActivo ? 'Remover' : 'Restaurar'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : tab === 'carrusel' ? (
          /* TAB CARRUSEL: Banners + Productos en oferta */
          <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Bloque 1: Banners */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold text-slate-900">Banners personalizados</h2>
                <p className="text-xs text-slate-500">
                  Aparecen primero en el carrusel principal ordenados por prioridad.
                </p>
              </div>

              <form
                onSubmit={guardarBanner}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    {bannerEditandoId ? 'Editar banner' : 'Agregar nuevo banner'}
                  </h3>
                  {bannerEditandoId && (
                    <button
                      type="button"
                      onClick={limpiarFormBanner}
                      className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-900"
                    >
                      Cancelar edición
                    </button>
                  )}
                </div>

                <Input
                  label="Título del banner *"
                  value={bannerTitulo}
                  onChange={(e) => setBannerTitulo(e.target.value)}
                  placeholder="Ej. Semana Gamer Hasta 30% OFF"
                  required
                />

                <ImageUploadField
                  label="Imagen del banner (URL o archivo) *"
                  value={bannerImagen}
                  onChange={setBannerImagen}
                  required
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label="Enlace (opcional)"
                    value={bannerEnlace}
                    onChange={(e) => setBannerEnlace(e.target.value)}
                    placeholder="/buscar?q=rtx"
                    containerClassName="sm:col-span-2"
                  />
                  <Input
                    label="Orden"
                    type="number"
                    min="0"
                    step="1"
                    value={bannerOrden}
                    onChange={(e) => setBannerOrden(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={bannerActivo}
                      onChange={(e) => setBannerActivo(e.target.checked)}
                      className="size-4 accent-brand"
                    />
                    Visible en el carrusel
                  </label>

                  <Button type="submit" icon="save" loading={guardandoBanner}>
                    {bannerEditandoId ? 'Actualizar banner' : 'Agregar banner'}
                  </Button>
                </div>
              </form>

              <div className="flex flex-col gap-3">
                {banners.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                    No hay banners configurados todavía.
                  </div>
                ) : (
                  banners.map((b) => (
                    <div
                      key={b.id}
                      className={`flex items-center gap-3 rounded-xl border bg-white p-3 ${
                        b.activo ? 'border-slate-200' : 'border-slate-200 opacity-65'
                      }`}
                    >
                      <img
                        src={b.imagen}
                        alt={b.titulo}
                        className="h-14 w-24 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{b.titulo}</p>
                        <p className="truncate text-xs text-slate-500">
                          Orden: {b.orden} · {b.enlace || '/search'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          size="sm"
                          variant={b.activo ? 'success' : 'outline'}
                          onClick={() => toggleBannerActivo(b)}
                        >
                          {b.activo ? 'Activo' : 'Oculto'}
                        </Button>
                        <Button size="sm" variant="outline" icon="edit" onClick={() => editarBanner(b)} />
                        <Button size="sm" variant="danger" icon="delete" onClick={() => borrarBanner(b)} />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Bloque 2: Productos en oferta en el carrusel */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold text-slate-900">Ofertas de productos en el carrusel</h2>
                <p className="text-xs text-slate-500">
                  Elige qué productos con oferta activa se muestran como slides en el carrusel.
                </p>
              </div>

              {productosEnOfertaActivos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  No hay productos con oferta activa. Edita un producto para activar su oferta primero.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {productosEnOfertaActivos.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                          {p.imagen_url ? (
                            <img src={p.imagen_url} alt={p.titulo} className="size-full object-contain p-0.5" />
                          ) : (
                            <Icon name="image" className="text-xl! text-slate-300" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-slate-900">{p.titulo}</p>
                          <p className="text-xs text-slate-500">
                            <span className="font-semibold text-rose-600">
                              {priceFormatter.format(p.precio_oferta!)}
                            </span>{' '}
                            <span className="line-through">{priceFormatter.format(p.precio)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {p.en_carrusel && (
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-slate-500">Orden:</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              defaultValue={p.orden_carrusel ?? 0}
                              onBlur={(e) => {
                                const val = Number(e.target.value);
                                if (val !== (p.orden_carrusel ?? 0)) {
                                  cambiarOrdenCarruselProducto(p, val);
                                }
                              }}
                              className="h-8 w-14 rounded-md border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 outline-none focus:border-brand focus:bg-white"
                            />
                          </div>
                        )}

                        <Button
                          size="sm"
                          variant={p.en_carrusel ? 'primary' : 'outline'}
                          icon={p.en_carrusel ? 'check' : 'add'}
                          disabled={ocupadoId === p.id}
                          onClick={() => toggleCarruselProducto(p)}
                        >
                          {p.en_carrusel ? 'Visible' : 'Mostrar'}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        ) : (
          /* TAB USUARIOS: Promover o revocar administradores */
          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Gestión de administradores</h2>
                <p className="text-xs text-slate-500">
                  Otorga o revoca permisos de administración a usuarios registrados.
                </p>
              </div>
              <Input
                icon="search"
                value={busquedaUsuario}
                onChange={(e) => setBusquedaUsuario(e.target.value)}
                placeholder="Buscar por nombre o correo..."
                containerClassName="w-full sm:max-w-xs"
              />
            </div>

            {(() => {
              const q = busquedaUsuario.trim().toLowerCase();
              const filtrados = usuarios.filter(
                (u) =>
                  !q ||
                  [u.nombre, u.apellido, u.email].some((v) => v?.toLowerCase().includes(q))
              );

              if (filtrados.length === 0) {
                return (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
                    No se encontraron usuarios.
                  </div>
                );
              }

              return (
                <div className="flex flex-col gap-2.5">
                  {filtrados.map((u) => {
                    const esAdmin = u.rol === 'admin';
                    const esYo = adminActual?.id_usuario === u.id_usuario;

                    return (
                      <div
                        key={u.id_usuario}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {u.nombre} {u.apellido}
                            </p>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                esAdmin
                                  ? 'bg-brand/15 text-brand-dark'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {esAdmin ? 'Admin' : 'Cliente'}
                            </span>
                            {esYo && (
                              <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-semibold text-white">
                                Tú
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-slate-500">{u.email}</p>
                        </div>

                        <Button
                          size="sm"
                          variant={esAdmin ? 'outline' : 'primary'}
                          icon={esAdmin ? 'person_remove' : 'admin_panel_settings'}
                          disabled={esYo || ocupadoUsuarioId === u.id_usuario}
                          onClick={() => cambiarRolUsuario(u)}
                        >
                          {esAdmin ? 'Quitar admin' : 'Hacer admin'}
                        </Button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        )}
      </main>

      <ToastStack toasts={toasts} onClose={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />
      <Footer />
    </div>
  );
}
