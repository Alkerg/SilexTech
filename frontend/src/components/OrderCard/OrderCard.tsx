import { Link } from 'react-router-dom';
import type { PedidoConItems } from '../../types/database';
import { etiquetaCampo, tarjeta } from '../../pages/Profile/ProfilePage';
import Icon from '../../shared/Icon/Icon';
import { priceFormatter } from '../../shared/priceFormatter';

const fechaFormatter = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long' });

const ESTILOS_ESTADO: Record<string, string> = {
  pendiente: 'border-amber-200 bg-amber-50 text-amber-700',
  pagado: 'border-sky-200 bg-sky-50 text-sky-700',
  enviado: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  entregado: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  completado: 'border-emerald-200 bg-emerald-50 text-emerald-600',
  cancelado: 'border-rose-200 bg-rose-50 text-rose-600',
};
const ESTILO_ESTADO_POR_DEFECTO = 'border-slate-200 bg-slate-50 text-slate-600';

function formatearFecha(fecha: string | null) {
  if (!fecha) return '—';
  const d = new Date(fecha);
  return Number.isNaN(d.getTime()) ? fecha : fechaFormatter.format(d);
}

function etiquetaEstado(estado: string) {
  return estado ? estado.charAt(0).toUpperCase() + estado.slice(1) : '—';
}

export default function OrderCard({ pedido }: { pedido: PedidoConItems }) {
  const estado = pedido.estado?.toLowerCase() ?? '';
  const unidades = pedido.articulos.reduce((suma, a) => suma + a.cantidad, 0);

  return (
    <article className={`${tarjeta} flex flex-col items-stretch overflow-hidden`}>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-50/70 px-6 py-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Número de Pedido</span>
            <span className="text-xs leading-[1.33] font-bold text-slate-900">#{pedido.id_pedido}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Fecha</span>
            <time
              dateTime={pedido.fecha_pedido ?? undefined}
              className="text-[13px] leading-[1.54] font-medium text-slate-900"
            >
              {formatearFecha(pedido.fecha_pedido)}
            </time>
          </div>
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Total</span>
            <span className="text-xs leading-[1.33] font-bold text-slate-900">
              {priceFormatter.format(pedido.total)}
            </span>
          </div>
        </div>

        <span
          className={`rounded-xs border px-2.5 py-1 text-xs leading-[1.33] font-semibold ${
            ESTILOS_ESTADO[estado] ?? ESTILO_ESTADO_POR_DEFECTO
          }`}
        >
          {etiquetaEstado(pedido.estado)}
        </span>
      </div>

      <ul className="flex flex-col items-stretch divide-y divide-slate-200 px-6">
        {pedido.articulos.map((articulo) => {
          const titulo = articulo.titulo ?? `Producto #${articulo.id_producto ?? '—'}`;
          return (
            <li key={articulo.id_item} className="flex items-center justify-between gap-4 py-4">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-slate-50">
                  {articulo.imagen_url ? (
                    <img
                      src={articulo.imagen_url}
                      alt=""
                      loading="lazy"
                      className="size-full object-contain p-1"
                    />
                  ) : (
                    <Icon name="inventory_2" className="text-slate-400" />
                  )}
                </div>
                <div className="flex min-w-0 flex-col items-start">
                  {articulo.id_producto != null ? (
                    <Link
                      to={`/producto/${articulo.id_producto}`}
                      className="line-clamp-2 text-xs leading-[1.33] font-semibold text-slate-900 hover:text-brand hover:underline"
                    >
                      {titulo}
                    </Link>
                  ) : (
                    <span className="line-clamp-2 text-xs leading-[1.33] font-semibold text-slate-900">{titulo}</span>
                  )}
                  <span className="text-[13px] leading-[1.54] font-medium text-slate-400">
                    {articulo.cantidad} × {priceFormatter.format(articulo.precio_unitario)}
                  </span>
                </div>
              </div>
              <span className="shrink-0 text-xs leading-[1.33] font-bold text-slate-900">
                {priceFormatter.format(articulo.subtotal)}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="flex justify-end border-t border-slate-200 px-6 py-3 text-[13px] leading-[1.54] font-medium text-slate-400">
        {unidades} {unidades === 1 ? 'artículo' : 'artículos'}
      </div>
    </article>
  );
}
