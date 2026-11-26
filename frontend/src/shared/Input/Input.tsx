import { useId, useState, type InputHTMLAttributes } from 'react';
import Icon from '../Icon/Icon';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  icon?: string;
  error?: string;
  containerClassName?: string;
}

export default function Input({
  id,
  label,
  icon,
  error,
  type,
  containerClassName = '',
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const [visible, setVisible] = useState(false);
  const esPassword = type === 'password';

  return (
    <div className={`flex flex-col items-stretch gap-1.5 ${containerClassName}`}>
      {label && (
        <label htmlFor={inputId} className="text-xs font-bold tracking-[0.3px] text-slate-600">
          {label}
        </label>
      )}
      <div
        className={`flex items-center gap-2.5 rounded-md border bg-slate-50 px-3.5 py-2.5 transition-colors focus-within:border-brand focus-within:bg-white ${
          error ? 'border-rose-400' : 'border-slate-200'
        }`}
      >
        {icon && <Icon name={icon} className="text-xl! text-slate-400" />}
        <input
          id={inputId}
          type={esPassword && visible ? 'text' : type}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
          className={`w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 ${className}`}
          {...props}
        />
        {esPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="flex cursor-pointer items-center"
          >
            <Icon name={visible ? 'visibility_off' : 'visibility'} className="text-xl! text-slate-400" />
          </button>
        )}
      </div>
      {error && (
        <span id={errorId} role="alert" className="text-xs text-rose-600">
          {error}
        </span>
      )}
    </div>
  );
}
