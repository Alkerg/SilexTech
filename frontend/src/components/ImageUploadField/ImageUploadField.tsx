import { useRef, useState, type ChangeEvent } from 'react';
import Button from '../../shared/Button/Button';
import Icon from '../../shared/Icon/Icon';
import Input from '../../shared/Input/Input';
import { subirImagen } from '../../services/api';

const MAX_BYTES = 5 * 1024 * 1024;
const TIPOS_PERMITIDOS = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

interface ImageUploadFieldProps {
  label?: string;
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  required?: boolean;
}

export default function ImageUploadField({
  label = 'Imagen',
  value,
  onChange,
  placeholder = 'https://ejemplo.com/imagen.jpg',
  required = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const manejarArchivo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setError('Formato no soportado. Usa JPG, PNG, WEBP o GIF.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('La imagen supera el límite de 5 MB.');
      return;
    }

    setError(null);
    setSubiendo(true);
    try {
      const { url } = await subirImagen(file);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setSubiendo(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <Input
          label={label}
          icon="link"
          type="text"
          value={value}
          onChange={(e) => {
            setError(null);
            onChange(e.target.value);
          }}
          placeholder={placeholder}
          required={required}
          error={error ?? undefined}
          containerClassName="flex-1"
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={TIPOS_PERMITIDOS.join(',')}
          onChange={manejarArchivo}
          className="hidden"
        />

        <Button
          variant="outline"
          icon="upload"
          loading={subiendo}
          onClick={() => fileInputRef.current?.click()}
          className="h-10.5 shrink-0"
        >
          {subiendo ? 'Subiendo...' : 'Subir archivo'}
        </Button>
      </div>

      {value.trim() && (
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
          <img
            src={value}
            alt="Vista previa"
            className="size-16 shrink-0 rounded-md border border-slate-200 bg-white object-contain"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-slate-700">Vista previa</p>
            <p className="truncate text-xs text-slate-500">{value}</p>
          </div>
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Quitar imagen"
            className="flex cursor-pointer items-center rounded-md p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
          >
            <Icon name="close" className="text-base!" />
          </button>
        </div>
      )}
    </div>
  );
}
