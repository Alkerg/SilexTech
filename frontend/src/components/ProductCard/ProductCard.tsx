import { useState } from 'react';
import { Link } from 'react-router-dom';

interface ProductCardProps {
  id: number;
  category: string;
  name: string;
  price: number;
  originalPrice?: number;
  imageUrl?: string;
  onAdd?: () => void;
}

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export default function ProductCard({
  id,
  category,
  name,
  price,
  originalPrice,
  imageUrl,
  onAdd,
}: ProductCardProps) {
  const [agregado, setAgregado] = useState(false);
  const hasDiscount = originalPrice !== undefined && originalPrice > price;
  const ahorro = hasDiscount && originalPrice ? originalPrice - price : 0;
  const porcentaje =
    hasDiscount && originalPrice && originalPrice > 0
      ? Math.round((ahorro / originalPrice) * 100)
      : 0;

  const handleAdd = () => {
    onAdd?.();
    setAgregado(true);
    setTimeout(() => setAgregado(false), 1200);
  };

  return (
    <article className="flex min-h-80 w-full flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:min-h-90.25 sm:p-5">
      <div className="relative flex h-48 w-full items-center justify-center rounded-md bg-slate-50 p-4">
        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 rounded bg-rose-600 px-2 py-0.5 text-xs font-bold text-white shadow-xs">
            -{porcentaje}%
          </span>
        )}
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="h-29.25 w-full max-w-53.5 object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = 'https://placehold.co/400x300/png?text=Sin+Imagen';
            }}
          />
        ) : (
          <span className="material-symbols-outlined text-4xl text-slate-300">image</span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-400">{category}</span>
          <Link to={`/producto/${id}`}>
            <h3 className="text-sm font-semibold text-slate-900 hover:underline">{name}</h3>
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-col items-start gap-0.5">
            {hasDiscount && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 line-through">
                  {priceFormatter.format(originalPrice)}
                </span>
                <span className="rounded bg-rose-50 px-1 py-0.2 text-[10px] font-bold text-rose-600">
                  -{porcentaje}%
                </span>
              </div>
            )}
            <span
              className={`text-lg font-bold ${hasDiscount ? 'text-brand-dark' : 'text-slate-900'}`}
            >
              {priceFormatter.format(price)}
            </span>
            {hasDiscount && (
              <span className="text-[11px] font-medium text-emerald-600">
                Ahorras {priceFormatter.format(ahorro)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={`flex cursor-pointer items-center gap-2 rounded-md px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:brightness-110 ${
              agregado ? 'bg-emerald-600' : 'bg-brand'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {agregado ? 'check' : 'shopping_bag'}
            </span>
            {agregado ? '¡Añadido!' : 'Añadir'}
          </button>
        </div>
      </div>
    </article>
  );
}
