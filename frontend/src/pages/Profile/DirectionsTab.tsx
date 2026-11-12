import Icon from "../../shared/Icon/Icon";
import { tarjeta, tituloSeccion } from "./ProfilePage";



interface Direction {
  nombre: string;
  lineas: string[];
  predeterminada?: boolean;
}

const directions: Direction[] = [
  {
    nombre: 'Alex Vance',
    lineas: [
      '742 Evergreen Terrace, Suite 400',
      'Miraflores, Lima, Lima',
      'Perú',
      'Tel: +1 (555) 382-9104',
    ],
    predeterminada: true,
  },
  {
    nombre: 'Alex Vance (Oficina)',
    lineas: [
      '100 Technology Parkway, Piso 3',
      'San Isidro, Lima, Lima',
      'Perú',
      'Tel: +1 (555) 382-9104',
    ],
  },
];

export default function DirectionsTab() {
  return (
    <section className="flex flex-col items-stretch gap-4">
      <div className="flex items-center justify-between">
        <h2 className={tituloSeccion}>Direcciones Guardadas</h2>
        <button
          type="button"
          className="flex cursor-pointer items-center gap-1 rounded-md bg-brand px-4 py-2 shadow-sm hover:brightness-110"
        >
          <Icon name="add" className="text-sm! text-white" />
          <span className="text-xs leading-[1.33] font-bold text-white">Nueva Dirección</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {directions.map((direccion) => (
          <article
            key={direccion.nombre}
            className={`${tarjeta} flex min-h-[202px] flex-col items-stretch justify-between gap-4 p-6`}
          >
            <div className="flex flex-col items-stretch gap-1">
              <div className="flex items-center justify-between">
                <span className="text-xs leading-[1.33] font-bold text-slate-900">
                  {direccion.nombre}
                </span>
                {direccion.predeterminada && (
                  <span className="rounded-xs border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs leading-[1.33] font-semibold text-slate-600">
                    Predeterminada
                  </span>
                )}
              </div>
              <address className="mt-1 text-[13px] leading-[1.625] font-medium text-slate-600 not-italic">
                {direccion.lineas.map((linea) => (
                  <span key={linea} className="block">
                    {linea}
                  </span>
                ))}
              </address>
            </div>

            <div className="flex flex-col items-stretch gap-2">
              <div className="h-px w-full bg-slate-200" />
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  className="cursor-pointer text-xs leading-[1.33] font-semibold text-brand-dark hover:underline"
                >
                  Editar
                </button>
                {!direccion.predeterminada && (
                  <button
                    type="button"
                    className="cursor-pointer text-xs leading-[1.33] font-semibold text-slate-900 hover:underline"
                  >
                    Marcar como predeterminada
                  </button>
                )}
                <button
                  type="button"
                  className="cursor-pointer text-xs leading-[1.33] font-semibold text-rose-600 hover:underline"
                >
                  Eliminar
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}