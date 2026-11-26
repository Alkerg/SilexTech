import { type SubmitEventHandler } from 'react';
import Button from '../../shared/Button/Button';
import Icon from '../../shared/Icon/Icon';
import Input from '../../shared/Input/Input';

export interface NewDirectionData {
  alias: string;
  destinatario: string;
  direccion: string;
  complemento: string;
  departamento: string;
  provincia: string;
  distrito: string;
  telefono: string;
  predeterminada: boolean;
}

interface NewDirectionModalProps {
  onClose: () => void;
  onSave?: (data: NewDirectionData) => void;
}

const etiqueta = 'text-xs leading-[1.2] font-bold tracking-[0.48px] text-slate-600';
const campo =
  'w-full rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-[1.2] text-slate-900 outline-none placeholder:text-slate-400 focus:border-brand';

function Selector({
  etiqueta: texto,
  name,
  required,
}: {
  etiqueta: string;
  name: string;
  required?: boolean;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col items-stretch gap-1.5">
      <span className={etiqueta}>{texto}</span>
      <div className="relative">
        <select
          name={name}
          required={required}
          defaultValue=""
          className={`${campo} cursor-pointer appearance-none pr-10 invalid:text-slate-400`}
        >
          <option value="" disabled>
            Selecciona
          </option>
        </select>
        <Icon
          name="expand_more"
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[18px]! text-slate-400"
        />
      </div>
    </label>
  );
}

export default function NewDirectionModal({ onClose, onSave }: NewDirectionModalProps) {

  const guardar: SubmitEventHandler<HTMLFormElement> = (e) => {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const valor = (clave: string) => String(datos.get(clave) ?? '').trim();

    onSave?.({
      alias: valor('alias'),
      destinatario: valor('destinatario'),
      direccion: valor('direccion'),
      complemento: valor('complemento'),
      departamento: valor('departamento'),
      provincia: valor('provincia'),
      distrito: valor('distrito'),
      telefono: valor('telefono'),
      predeterminada: datos.get('predeterminada') === 'on',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="nueva-direccion-titulo"
        onClick={(e) => e.stopPropagation()}
        className="relative flex w-full max-w-[560px] flex-col items-stretch gap-6 rounded-xl border border-slate-200 bg-white p-8 shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute top-4 right-4 flex size-8 cursor-pointer items-center justify-center rounded-md bg-white hover:bg-slate-100"
        >
          <Icon name="close" className="text-xl! text-slate-400" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
            <Icon name="add_location_alt" className="text-[22px]! text-brand-dark" />
          </div>
          <div className="flex flex-col items-start gap-0.5">
            <h2
              id="nueva-direccion-titulo"
              className="text-xl leading-[1.4] font-bold text-slate-900"
            >
              Nueva dirección
            </h2>
            <p className="text-[13px] leading-[1.2] text-slate-400">
              Añade una dirección de envío a tu cuenta
            </p>
          </div>
        </div>

        <form onSubmit={guardar} className="flex flex-col items-stretch gap-6">
          <div className="flex flex-col items-stretch gap-4">
            <div className="flex items-center gap-4">
              <Input
                label="Alias de la dirección"
                name="alias"
                placeholder="Ej. Casa, Oficina"
                containerClassName="min-w-0 flex-1"
              />
              <Input
                label="Destinatario *"
                name="destinatario"
                placeholder="Nombre y apellidos"
                required
                containerClassName="min-w-0 flex-1"
              />
            </div>

            <Input
              label="Dirección (calle y número) *"
              name="direccion"
              placeholder="Ej. 742 Evergreen Terrace"
              required
            />

            <Input
              label="Apartamento, piso o suite"
              name="complemento"
              placeholder="Opcional"
            />

            <div className="flex items-center gap-4">
              <Selector etiqueta="Departamento *" name="departamento" required />
              <Selector etiqueta="Provincia *" name="provincia" required />
              <Selector etiqueta="Distrito *" name="distrito" required />
            </div>

            <Input
              label="Teléfono *"
              name="telefono"
              type="tel"
              placeholder="+1 (000) 000-0000"
              required
            />

            <label className="flex cursor-pointer items-center gap-2.5 pt-1">
              <input
                type="checkbox"
                name="predeterminada"
                className="size-[18px] cursor-pointer rounded-sm border border-slate-300 accent-brand"
              />
              <span className="text-sm leading-[1.2] text-slate-900">
                Usar como dirección predeterminada
              </span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" size="lg" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" size="lg" icon="check">
              Guardar dirección
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
