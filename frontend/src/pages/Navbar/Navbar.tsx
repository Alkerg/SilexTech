import Icon from "../../shared/Icon/Icon";
import logo from '../../assets/landing/logo.jpg';

export default function Navbar({ cartCount }: { cartCount: number }) {
  return (
    <header className="sticky top-0 z-10 flex h-20 items-center gap-8 border-b border-slate-200 bg-white/90 px-8 backdrop-blur">
      <div className="flex items-center gap-6">
        <a href="/" className="flex items-center gap-3">
          <img src={logo} alt="" className="size-8 shrink-0 object-cover" />
          <span className="font-display text-xl leading-[1.2] font-bold tracking-[-0.5px] text-slate-900">
            Silex<span className="text-brand-dark">Tech</span>
          </span>
        </a>

        <button
          type="button"
          className="flex cursor-pointer items-center gap-2 rounded-md bg-slate-900 px-4 py-2 shadow-sm"
        >
          <Icon name="grid_view" className="text-base! text-white" />
          <span className="text-sm font-semibold tracking-[0.35px] text-white">Categorías</span>
          <Icon name="expand_less" className="text-base! text-slate-300" />
        </button>
      </div>

      <label className="flex flex-1 items-center gap-2.5 rounded-md bg-slate-100 px-3.5 py-2">
        <Icon name="search" className="text-xl! text-slate-400" />
        <input
          type="search"
          placeholder="Buscar tarjetas gráficas, procesadores, monitores, SSDs..."
          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </label>

      <div className="flex items-center gap-5">
        <button type="button" aria-label="Carrito" className="relative size-6 cursor-pointer">
          <Icon name="shopping_cart" className="absolute top-0 left-0 text-slate-700" />
          <span className="absolute -top-1 left-3.5 flex size-4 items-center justify-center rounded-full bg-slate-900 text-[10px] leading-[1.2] font-bold text-white">
            {cartCount}
          </span>
        </button>

        <div className="h-6 w-px shrink-0 bg-slate-200" />

        <button
          type="button"
          className="flex cursor-pointer items-center gap-2 rounded-md bg-brand px-4 py-2 shadow-sm hover:brightness-110"
        >
          <Icon name="login" className="text-[18px]! text-white" />
          <span className="text-sm font-semibold text-white">Iniciar sesión</span>
        </button>
      </div>
    </header>
  );
}



