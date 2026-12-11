import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ImageUploadField from '../../components/ImageUploadField/ImageUploadField';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Input from '../../shared/Input/Input';
import Navbar, { invalidarCacheNavbar } from '../../shared/Navbar/Navbar';
import Spinner from '../../shared/Spinner/Spinner';
import {
  actualizarProducto,
  crearProducto,
  getCategorias,
  getMarcas,
  getProductoAdminPorId,
} from '../../services/api';
import type { Categoria, Marca } from '../../types/database';

export default function AdminProductFormPage() {
  const { id } = useParams();
  const esEdicion = Boolean(id);
  const navigate = useNavigate();

  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('0');
  const [imagenUrl, setImagenUrl] = useState('');
  const [idCategoria, setIdCategoria] = useState('');
  const [idSubcategoria, setIdSubcategoria] = useState('');
  const [marcaId, setMarcaId] = useState('');
  const [enOferta, setEnOferta] = useState(false);
  const [precioOferta, setPrecioOferta] = useState('');
  const [enCarrusel, setEnCarrusel] = useState(false);
  const [ordenCarrusel, setOrdenCarrusel] = useState('0');

  useEffect(() => {
    let activo = true;
    setCargando(true);
    setError(null);

    Promise.all([
      getCategorias().catch(() => []),
      getMarcas().catch(() => []),
      id ? getProductoAdminPorId(id) : Promise.resolve(null),
    ])
      .then(([cats, mrcs, prod]) => {
        if (!activo) return;
        setCategorias(cats);
        setMarcas(mrcs);
        if (prod) {
          setTitulo(prod.titulo);
          setDescripcion(prod.descripcion ?? '');
          setPrecio(String(prod.precio));
          setStock(String(prod.stock ?? 0));
          setImagenUrl(prod.imagen_url ?? '');
          setIdCategoria(prod.id_categoria ? String(prod.id_categoria) : '');
          setIdSubcategoria(prod.id_subcategoria ? String(prod.id_subcategoria) : '');
          setMarcaId(prod.marca_id ? String(prod.marca_id) : '');
          setEnOferta(Boolean(prod.en_oferta));
          setPrecioOferta(prod.precio_oferta != null ? String(prod.precio_oferta) : '');
          setEnCarrusel(Boolean(prod.en_carrusel));
          setOrdenCarrusel(String(prod.orden_carrusel ?? 0));
        }
      })
      .catch((err) => {
        if (!activo) return;
        setError(err instanceof Error ? err.message : 'No se pudo cargar el producto');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });

    return () => {
      activo = false;
    };
  }, [id]);

  const categoriaSeleccionada = categorias.find((c) => String(c.id_categoria) === idCategoria);
  const subcategorias = categoriaSeleccionada?.subcategorias ?? [];

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const precioNum = Number(precio);
    if (!Number.isFinite(precioNum) || precioNum <= 0) {
      setError('El precio regular debe ser mayor a 0.');
      return;
    }

    const stockNum = Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setError('El stock debe ser un número entero mayor o igual a 0.');
      return;
    }

    let precioOfertaNum: number | null = null;
    if (enOferta) {
      precioOfertaNum = Number(precioOferta);
      if (!Number.isFinite(precioOfertaNum) || precioOfertaNum <= 0 || precioOfertaNum >= precioNum) {
        setError('El precio de oferta debe ser mayor a 0 y menor al precio regular.');
        return;
      }
    }

    const ordenNum = Number(ordenCarrusel);
    if (enOferta && enCarrusel && (!Number.isInteger(ordenNum) || ordenNum < 0)) {
      setError('El orden en carrusel debe ser un entero mayor o igual a 0.');
      return;
    }

    setGuardando(true);
    try {
      const payload = {
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        precio: precioNum,
        stock: stockNum,
        imagen_url: imagenUrl.trim() || null,
        id_categoria: idCategoria ? Number(idCategoria) : null,
        id_subcategoria: idSubcategoria ? Number(idSubcategoria) : null,
        marca_id: marcaId ? Number(marcaId) : null,
        en_oferta: enOferta,
        precio_oferta: enOferta ? precioOfertaNum : null,
        en_carrusel: enOferta ? enCarrusel : false,
        orden_carrusel: enOferta && enCarrusel ? ordenNum : 0,
      };

      if (esEdicion && id) {
        await actualizarProducto(id, payload);
      } else {
        await crearProducto(payload);
      }

      invalidarCacheNavbar();
      navigate('/inventario');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el producto');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Link
              to="/inventario"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-dark"
            >
              <Icon name="arrow_back" className="text-base!" /> Volver al panel
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {esEdicion ? 'Editar producto' : 'Nuevo producto'}
            </h1>
          </div>
        </div>

        {cargando ? (
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
            <Spinner />
          </div>
        ) : (
          <form
            onSubmit={guardar}
            className="flex flex-col gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <Icon name="error" className="text-lg!" />
                <span>{error}</span>
              </div>
            )}

            <Input
              label="Título del producto *"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej. Tarjeta Gráfica NVIDIA RTX 5080 16GB"
              required
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="descripcion-prod" className="text-xs font-bold tracking-[0.3px] text-slate-600">
                Descripción
              </label>
              <textarea
                id="descripcion-prod"
                rows={4}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Especificaciones y detalles principales del producto..."
                className="w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-brand focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="cat-select" className="text-xs font-bold tracking-[0.3px] text-slate-600">
                  Categoría
                </label>
                <select
                  id="cat-select"
                  value={idCategoria}
                  onChange={(e) => {
                    setIdCategoria(e.target.value);
                    setIdSubcategoria('');
                  }}
                  className="h-10.5 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand focus:bg-white"
                >
                  <option value="">Sin categoría</option>
                  {categorias.map((c) => (
                    <option key={c.id_categoria} value={c.id_categoria}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="subcat-select" className="text-xs font-bold tracking-[0.3px] text-slate-600">
                  Subcategoría
                </label>
                <select
                  id="subcat-select"
                  value={idSubcategoria}
                  onChange={(e) => setIdSubcategoria(e.target.value)}
                  disabled={subcategorias.length === 0}
                  className="h-10.5 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand focus:bg-white disabled:opacity-50"
                >
                  <option value="">Sin subcategoría</option>
                  {subcategorias.map((s) => (
                    <option key={s.id_subcategoria} value={s.id_subcategoria}>
                      {s.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="marca-select" className="text-xs font-bold tracking-[0.3px] text-slate-600">
                  Marca
                </label>
                <select
                  id="marca-select"
                  value={marcaId}
                  onChange={(e) => setMarcaId(e.target.value)}
                  className="h-10.5 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-brand focus:bg-white"
                >
                  <option value="">Sin marca</option>
                  {marcas.map((m) => (
                    <option key={m.id_marca} value={m.id_marca}>
                      {m.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Precio regular *"
                type="number"
                step="0.01"
                min="0.01"
                value={precio}
                onChange={(e) => setPrecio(e.target.value)}
                placeholder="0.00"
                required
              />
              <Input
                label="Stock disponible *"
                type="number"
                step="1"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>

            <ImageUploadField
              label="Imagen del producto (URL o archivo)"
              value={imagenUrl}
              onChange={setImagenUrl}
            />

            <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Oferta y Carrusel</h2>
                  <p className="text-xs text-slate-500">
                    Configura un precio promocional y decide si aparece en el carrusel principal.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={enOferta}
                    onChange={(e) => {
                      const activoOferta = e.target.checked;
                      setEnOferta(activoOferta);
                      if (!activoOferta) setEnCarrusel(false);
                    }}
                    className="size-4 accent-brand"
                  />
                  En oferta
                </label>
              </div>

              {enOferta && (
                <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
                  <Input
                    label="Precio de oferta *"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={precioOferta}
                    onChange={(e) => setPrecioOferta(e.target.value)}
                    placeholder="Menor al precio regular"
                    required={enOferta}
                  />

                  <div className="flex items-center pt-5">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                      <input
                        type="checkbox"
                        checked={enCarrusel}
                        onChange={(e) => setEnCarrusel(e.target.checked)}
                        className="size-4 accent-brand"
                      />
                      Mostrar en carrusel
                    </label>
                  </div>

                  {enCarrusel && (
                    <Input
                      label="Orden en carrusel"
                      type="number"
                      step="1"
                      min="0"
                      value={ordenCarrusel}
                      onChange={(e) => setOrdenCarrusel(e.target.value)}
                    />
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <Button variant="outline" onClick={() => navigate('/inventario')}>
                Cancelar
              </Button>
              <Button type="submit" icon="save" loading={guardando}>
                {esEdicion ? 'Guardar cambios' : 'Crear producto'}
              </Button>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
