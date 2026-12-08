import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getPedido } from '../../services/api';
import Button from '../../shared/Button/Button';
import Footer from '../../shared/Footer/Footer';
import Icon from '../../shared/Icon/Icon';
import Navbar from '../../shared/Navbar/Navbar';
import Spinner from '../../shared/Spinner/Spinner';
import type { PedidoConItems } from '../../types/database';

const precio = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const location = useLocation();
  const pedidoInicial = (location.state as { pedido?: PedidoConItems } | null)?.pedido ?? null;

  const [pedido, setPedido] = useState<PedidoConItems | null>(
    pedidoInicial && String(pedidoInicial.id_pedido) === id ? pedidoInicial : null
  );
  const [cargando, setCargando] = useState(!pedido);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pedido || !id) return;
    let activo = true;
    setCargando(true);
    setError(null);
    getPedido(id)
      .then((data) => {
        if (activo) setPedido(data);
      })
      .catch((err) => {
        if (activo) setError(err instanceof Error ? err.message : 'No se pudo cargar el pedido');
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => {
      activo = false;
    };
  }, [id, pedido]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        {cargando ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="lg" />
          </div>
        ) : error || !pedido ? (
          <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-rose-200 bg-rose-50 p-10 text-center text-rose-700">
            <Icon name="error" className="text-4xl!" />
            <p className="font-medium">{error ?? 'Pedido no encontrado.'}</p>
            <Link to="/perfil">
              <Button variant="outline">Ir a mis pedidos</Button>
            </Link>
          </div>
        ) : (
          <section className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Icon name="check_circle" className="text-4xl!" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-[-0.5px] text-slate-900 sm:text-3xl">
                ¡Pedido confirmado!
              </h1>
              <p className="text-sm text-slate-600">
                Hemos recibido tu pedido{' '}
                <strong className="font-bold text-slate-900">#{pedido.id_pedido}</strong> y ya reservamos tus
                productos.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-700">
                  Pedido #{pedido.id_pedido}
                </span>
                <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700 capitalize">
                  {pedido.estado}
                </span>
              </div>
            </div>

            <div className="h-px w-full bg-slate-200" />

            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-bold text-slate-900">Resumen del pedido</h2>
              <ul className="divide-y divide-slate-100">
                {pedido.articulos.map((art) => (
                  <li key={art.id_item} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100">
                        {art.imagen_url ? (
                          <img src={art.imagen_url} alt={art.titulo ?? ''} className="size-full object-cover" />
                        ) : (
                          <Icon name="image" className="text-xl! text-slate-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{art.titulo ?? 'Producto'}</p>
                        <p className="text-xs text-slate-500">
                          {art.cantidad} × {precio.format(art.precio_unitario)}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-bold text-slate-900">{precio.format(art.subtotal)}</span>
                  </li>
                ))}
              </ul>

              <div className="h-px w-full bg-slate-200" />

              <div className="flex items-baseline justify-between text-base font-bold text-slate-900">
                <span>Total</span>
                <span>{precio.format(pedido.total)}</span>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
              <Link to="/search">
                <Button variant="outline" className="w-full sm:w-auto">
                  Seguir comprando
                </Button>
              </Link>
              <Link to="/perfil">
                <Button icon="receipt_long" className="w-full sm:w-auto">
                  Ver mis pedidos
                </Button>
              </Link>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
