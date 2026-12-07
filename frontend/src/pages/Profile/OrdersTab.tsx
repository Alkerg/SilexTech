import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OrderCard from '../../components/OrderCard/OrderCard';
import { getMisPedidos } from '../../services/api';
import Button from '../../shared/Button/Button';
import Icon from '../../shared/Icon/Icon';
import type { PedidoConItems } from '../../types/database';
import { tarjeta, tituloSeccion } from './ProfilePage';

function SkeletonPedido() {
  return (
    <div className={`${tarjeta} flex animate-pulse flex-col overflow-hidden`} aria-hidden="true">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
        <div className="flex gap-6">
          <div className="h-8 w-24 rounded bg-slate-200" />
          <div className="h-8 w-28 rounded bg-slate-200" />
          <div className="h-8 w-20 rounded bg-slate-200" />
        </div>
        <div className="h-6 w-20 rounded bg-slate-200" />
      </div>
      <div className="flex items-center gap-4 p-6">
        <div className="size-12 rounded-md bg-slate-200" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-3 w-1/2 rounded bg-slate-200" />
          <div className="h-3 w-24 rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export default function OrdersTab() {
  const [pedidos, setPedidos] = useState<PedidoConItems[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const reintentar = useCallback(() => setIntento((n) => n + 1), []);

  useEffect(() => {
    let vigente = true;

    const cargar = async () => {
      setCargando(true);
      setError(null);
      try {
        const datos = await getMisPedidos();
        if (vigente) setPedidos(datos);
      } catch (err) {
        console.error('Error al cargar los pedidos:', err);
        if (vigente) setError('No se pudieron cargar tus pedidos.');
      } finally {
        if (vigente) setCargando(false);
      }
    };

    cargar();
    return () => {
      vigente = false;
    };
  }, [intento]);

  return (
    <section className="flex flex-col items-stretch gap-4">
      <div className="flex items-center justify-between">
        <h2 className={tituloSeccion}>Historial de Pedidos</h2>
        {!cargando && !error && (
          <span className="text-[11px] leading-[1.27] font-bold tracking-[0.66px] text-slate-400">
            {pedidos.length} {pedidos.length === 1 ? 'pedido registrado' : 'pedidos registrados'}
          </span>
        )}
      </div>

      {cargando ? (
        <div className="flex flex-col items-stretch gap-4" role="status" aria-label="Cargando pedidos">
          <SkeletonPedido />
          <SkeletonPedido />
        </div>
      ) : error ? (
        <div className={`${tarjeta} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
          <Icon name="error" className="text-3xl text-rose-500" />
          <p className="text-sm font-medium text-slate-700">{error}</p>
          <Button size="sm" variant="outline" icon="refresh" onClick={reintentar}>
            Reintentar
          </Button>
        </div>
      ) : pedidos.length === 0 ? (
        <div className={`${tarjeta} flex flex-col items-center gap-3 px-6 py-10 text-center`}>
          <Icon name="receipt_long" className="text-3xl text-slate-300" />
          <p className="text-sm font-semibold text-slate-900">Aún no tienes pedidos</p>
          <p className="text-[13px] text-slate-400">Cuando realices una compra, aparecerá aquí.</p>
          <Link to="/buscar" className="text-sm font-semibold text-brand hover:underline">
            Explorar productos
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-stretch gap-4">
          {pedidos.map((pedido) => (
            <OrderCard key={pedido.id_pedido} pedido={pedido} />
          ))}
        </div>
      )}
    </section>
  );
}
