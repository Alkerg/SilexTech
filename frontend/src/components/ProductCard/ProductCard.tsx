interface ProductCardProps {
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
  category,
  name,
  price,
  originalPrice,
  imageUrl,
  onAdd,
}: ProductCardProps) {
  const hasDiscount = originalPrice !== undefined;

  return (
    <article className="flex h-[361px] w-[286px] flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex h-48 w-full items-center justify-center rounded-md bg-slate-50 p-4">
        {imageUrl && (
          <img src={imageUrl} alt={name} className="h-[117px] w-[214px] object-cover" />
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-xs text-slate-400">{category}</span>
          <h3 className="text-sm font-semibold text-slate-900">{name}</h3>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex flex-col items-start">
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">
                {priceFormatter.format(originalPrice)}
              </span>
            )}
            <span
              className={`text-lg font-bold ${hasDiscount ? 'text-brand-dark' : 'text-slate-900'}`}
            >
              {priceFormatter.format(price)}
            </span>
          </div>

          <button
            type="button"
            onClick={onAdd}
            className="flex cursor-pointer items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white shadow-sm hover:brightness-110"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              shopping_bag
            </span>
            Añadir
          </button>
        </div>
      </div>
    </article>
  );
}
