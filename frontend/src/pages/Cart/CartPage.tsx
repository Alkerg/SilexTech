import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart, type ItemCarrito } from '../../context/CartContext';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import Spinner from '../../shared/Spinner/Spinner';
import type { PedidoConItems } from '../../types/database';

const precio = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function CartPage() {
  const { user, abrirModal } = useAuth();
  const {
    items,
    totalItems,
    subtotal,
    envio,
    envioGratisDesde,
    total,
    cargando,
    error,
    erroresStock,
    actualizarCantidad,
    eliminar,
    finalizarCompra,
  } = useCart();
  const errorStockPorId = new Map(erroresStock.map((e) => [e.id_producto, e]));
  const [ocupadoId, setOcupadoId] = useState<number | null>(null);
  const [itemAEliminar, setItemAEliminar] = useState<ItemCarrito | null>(null);
  const [finalizando, setFinalizando] = useState(false);
  const [pedidoCreado, setPedidoCreado] = useState<PedidoConItems | null>(null);

  useEffect(() => {
    if (!itemAEliminar) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && ocupadoId === null) setItemAEliminar(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [itemAEliminar, ocupadoId]);

  const cambiarCantidad = async (productId: number, cantidad: number) => {
    setOcupadoId(productId);
    try {
      await actualizarCantidad(productId, cantidad);
    } finally {
      setOcupadoId(null);
    }
  };

  const confirmarEliminacion = async () => {
    if (!itemAEliminar) return;
    const { product_id } = itemAEliminar;
    setOcupadoId(product_id);
    try {
      await eliminar(product_id);
      setItemAEliminar(null);
    } finally {
      setOcupadoId(null);
    }
  };

  const comprar = async () => {
    if (!user) {
      abrirModal('login');
      return;
    }
    setFinalizando(true);
    try {
      const pedido = await finalizarCompra();
      if (pedido) setPedidoCreado(pedido);
    } finally {
      setFinalizando(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between border-b border-slate-200 pb-4">
          <h1 className="font-display text-3xl font-bold tracking-[-0.6px] text-slate-900">
            Mi carrito
            {totalItems > 0 && (
              <span className="ml-2 text-base font-medium text-slate-400">
                ({totalItems} {totalItems === 1 ? 'producto' : 'productos'})
              </span>
            )}
          </h1>
          <Link to="/search" className="text-sm font-semibold text-brand-dark hover:underline">
            Seguir comprando
          </Link>
        </div>

        {error && (
          <div role="alert" className="flex flex-col gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <p className="font-semibold">{error}</p>
            {erroresStock.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-xs text-rose-700">
                {erroresStock.map((e) => (
                  <li key={e.id_producto}>
                    <span className="font-semibold">{e.titulo}</span>: solicitaste {e.solicitado}, disponible{' '}
                    {e.disponible}.
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {pedidoCreado && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Icon name="check_circle" className="text-2xl! text-emerald-600" />
              <div>
                <p className="font-bold">¡Pedido #{pedidoCreado.id_pedido} creado con éxito!</p>
                <p className="text-xs text-emerald-700">
                  Total registrado: {precio.format(pedidoCreado.total)} · Estado: {pedidoCreado.estado}
                </p>
              </div>
            </div>
            <Link to="/perfil" className="text-sm font-semibold text-emerald-800 hover:underline">
              Ver mis pedidos
            </Link>
          </div>
        )}

        {cargando ? (
          <div className="flex items-center justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Icon name="remove_shopping_cart" className="text-5xl! text-slate-300" />
            <p className="text-base font-medium text-slate-700">Tu carrito está vacío.</p>
            <Link to="/search">
              <Button>Explorar productos</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
            <section className="flex flex-col gap-3 lg:col-span-2">
              {items.map((item) => {
                const ocupado = ocupadoId === item.product_id;
                const falloStock = errorStockPorId.get(item.product_id);
                return (
                  <article
                    key={item.id}
                    className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                      falloStock ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200 bg-white'
                    }`}
                  >
                    <Link
                      to={`/producto/${item.product_id}`}
                      className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100"
                    >
                      {item.imagen_url ? (
                        <img src={item.imagen_url} alt={item.titulo} className="size-full object-cover" />
                      ) : (
                        <Icon name="image" className="text-3xl! text-slate-300" />
                      )}
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <Link
                        to={`/producto/${item.product_id}`}
                        className="truncate text-sm font-bold text-slate-900 hover:text-brand"
                      >
                        {item.titulo}
                      </Link>
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-slate-900">{precio.format(item.precio_actual)}</span>
                        {item.en_oferta && item.precio_actual < item.precio && (
                          <span className="text-xs text-slate-400 line-through">{precio.format(item.precio)}</span>
                        )}
                      </div>
                      <span className={`text-xs ${falloStock ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
                        {falloStock
                          ? `Stock insuficiente: solo quedan ${falloStock.disponible} disponible(s)`
                          : `Stock disponible: ${item.stock}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="flex items-center rounded-md border border-slate-200">
                        <button
                          type="button"
                          aria-label={`Disminuir cantidad de ${item.titulo}`}
                          disabled={ocupado || item.quantity <= 1}
                          onClick={() => cambiarCantidad(item.product_id, item.quantity - 1)}
                          className="flex size-8 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Icon name="remove" className="text-base!" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.titulo}`}
                          disabled={ocupado || item.quantity >= item.stock || item.quantity >= 99}
                          onClick={() => cambiarCantidad(item.product_id, item.quantity + 1)}
                          className="flex size-8 cursor-pointer items-center justify-center text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Icon name="add" className="text-base!" />
                        </button>
                      </div>

                      <span className="min-w-20 text-right text-sm font-bold text-slate-900">
                        {precio.format(item.subtotal)}
                      </span>

                      <button
                        type="button"
                        aria-label={`Eliminar ${item.titulo}`}
                        disabled={ocupado}
                        onClick={() => setItemAEliminar(item)}
                        className="flex cursor-pointer items-center justify-center rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      >
                        <Icon name="delete" className="text-xl!" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">Resumen</h2>
              <div className="flex flex-col gap-2 text-sm text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-900">{precio.format(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Envío</span>
                  <span className="font-semibold text-slate-900">{envio === 0 ? 'Gratis' : precio.format(envio)}</span>
                </div>
                {envio > 0 && (
                  <p className="text-xs text-slate-500">
                    Envío gratis a partir de {precio.format(envioGratisDesde)}.
                  </p>
                )}
              </div>
              <div className="h-px w-full bg-slate-200" />
              <div className="flex items-baseline justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{precio.format(total)}</span>
              </div>
              <Button
                icon="payments"
                loading={finalizando}
                disabled={ocupadoId !== null}
                onClick={comprar}
                className="w-full"
              >
                Pagar
              </Button>
              {!user && (
                <p className="text-center text-xs text-slate-500">
                  Inicia sesión para completar el pago.
                </p>
              )}
            </aside>
          </div>
        )}
      </main>

      <Footer />

      {itemAEliminar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-delete-title"
          onClick={() => ocupadoId === null && setItemAEliminar(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                <Icon name="delete" className="text-xl!" />
              </div>
              <div className="flex flex-col gap-1">
                <h2 id="confirm-delete-title" className="text-base font-bold text-slate-900">
                  Eliminar producto
                </h2>
                <p className="text-sm text-slate-600">
                  ¿Seguro que quieres quitar <strong className="text-slate-900">{itemAEliminar.titulo}</strong> de tu
                  carrito?
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" disabled={ocupadoId !== null} onClick={() => setItemAEliminar(null)}>
                Cancelar
              </Button>
              <Button variant="danger" loading={ocupadoId === itemAEliminar.product_id} onClick={confirmarEliminacion}>
                Eliminar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
