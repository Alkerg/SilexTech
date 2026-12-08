import Icon from '../Icon/Icon';

export interface ToastItem {
  id: number;
  message: string;
  variant?: 'success' | 'error';
}

export default function ToastStack({
  toasts,
  onClose,
}: {
  toasts: ToastItem[];
  onClose: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div aria-live="polite" className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => {
        const esError = toast.variant === 'error';
        return (
          <div
            key={toast.id}
            role={esError ? 'alert' : 'status'}
            className={`flex max-w-sm items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              esError
                ? 'border-rose-200 bg-rose-50 text-rose-800'
                : 'border-emerald-200 bg-white text-slate-900'
            }`}
          >
            <Icon
              name={esError ? 'error' : 'check_circle'}
              className={`text-xl! ${esError ? 'text-rose-600' : 'text-emerald-600'}`}
            />
            <span>{toast.message}</span>
            <button
              type="button"
              aria-label="Cerrar notificación"
              onClick={() => onClose(toast.id)}
              className="ml-auto flex cursor-pointer items-center text-slate-400 hover:text-slate-700"
            >
              <Icon name="close" className="text-base!" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
