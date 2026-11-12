import type { Order } from "../../pages/Profile/OrdersTab";
import { etiquetaCampo, tarjeta } from "../../pages/Profile/ProfilePage";
import Icon from "../../shared/Icon/Icon";

export default function OrderCard({ pedido }: { pedido: Order }) {
  return (
    <article className={`${tarjeta} flex flex-col items-stretch overflow-hidden`}>
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
        <div className="flex items-center gap-6">
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Número de Pedido</span>
            <span className="text-xs leading-[1.33] font-bold text-slate-900">{pedido.numero}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Fecha</span>
            <span className="text-[13px] leading-[1.54] font-medium text-slate-900">{pedido.fecha}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className={etiquetaCampo}>Total</span>
            <span className="text-xs leading-[1.33] font-bold text-slate-900">{pedido.total}</span>
          </div>
        </div>

        <span className="rounded-xs border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs leading-[1.33] font-semibold text-emerald-600">
          {pedido.estado}
        </span>
      </div>

      <div className="flex flex-col items-stretch gap-4 p-6">
        {pedido.articulos.map((articulo, i) => (
          <div key={articulo.nombre} className="flex flex-col items-stretch gap-4">
            {i > 0 && <div className="h-px w-full bg-slate-200" />}
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50">
                  <Icon name={articulo.icono} className="text-slate-400" />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-xs leading-[1.33] font-semibold text-slate-900">
                    {articulo.nombre}
                  </span>
                  <span className="text-[13px] leading-[1.54] font-medium text-slate-400">
                    {articulo.detalle}
                  </span>
                </div>
              </div>
              <span className="text-xs leading-[1.33] font-bold text-slate-900">{articulo.precio}</span>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}