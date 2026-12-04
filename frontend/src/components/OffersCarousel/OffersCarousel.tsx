import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import fondoOferta from '../../assets/landing/fondo-imag.jpg';
import Icon from '../../shared/Icon/Icon';
import { priceFormatter } from '../../shared/priceFormatter';
import type { ProductoConCategoria } from '../../types/database';

interface Oferta {
  id: number;
  etiqueta: string;
  tituloBlanco: string;
  tituloDestacado: string;
  descripcion: string;
  precio: number;
  precioOriginal: number;
  imagen: string;
}

const INTERVALO_MS = 6000;

function aOferta(p: ProductoConCategoria): Oferta {
  const palabras = p.titulo.split(' ');
  const destacado = palabras.pop() ?? '';
  return {
    id: p.id,
    etiqueta: 'Oferta Especial por Tiempo Limitado',
    tituloBlanco: palabras.length ? `${palabras.join(' ')} ` : '',
    tituloDestacado: destacado,
    descripcion: p.descripcion ?? '',
    precio: p.precio_oferta ?? p.precio,
    precioOriginal: p.precio,
    imagen: p.imagen_url ?? fondoOferta,
  };
}

export default function OffersCarousel({ productos }: { productos: ProductoConCategoria[] }) {
  const ofertas = productos
    .filter((p) => p.en_oferta && p.precio_oferta !== null && p.precio_oferta < p.precio)
    .map(aOferta);
  const total = ofertas.length;
  const [indice, setIndice] = useState(0);

  // Avance automático; se reinicia cada vez que el usuario cambia de oferta.
  useEffect(() => {
    if (total < 2) return;
    const t = setTimeout(() => setIndice((i) => (i + 1) % total), INTERVALO_MS);
    return () => clearTimeout(t);
  }, [indice, total]);

  if (total === 0) return null;

  const actual = indice % total;
  const oferta = ofertas[actual];
  const anterior = () => setIndice((actual - 1 + total) % total);
  const siguiente = () => setIndice((actual + 1) % total);

  const ahorro = oferta.precioOriginal - oferta.precio;
  const porcentaje =
    oferta.precioOriginal > 0 ? Math.round((ahorro / oferta.precioOriginal) * 100) : 0;

  return (
    <section className="relative flex min-h-80 w-full overflow-hidden rounded-2xl bg-slate-950 sm:min-h-96 lg:h-115">
      <img
        src={oferta.imagen}
        alt=""
        className="absolute inset-0 size-full object-cover opacity-40 lg:inset-x-0 lg:-top-25.25 lg:h-165.75"
      />
      <div className="absolute inset-0 bg-linear-to-r from-slate-950 from-0% via-slate-950/80 via-50% to-transparent to-100%" />

      <div className="relative z-1 flex w-full flex-col items-start gap-4 px-6 pt-8 pb-16 sm:gap-5 sm:px-16 sm:py-10 sm:pb-14 lg:absolute lg:top-1 lg:bottom-0 lg:left-0 lg:w-2xl lg:max-w-full lg:gap-6 lg:px-20 lg:py-12 lg:pb-16">
        <div className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-rose-600" />
          <span className="text-xs font-semibold tracking-[1.2px] text-rose-300 uppercase">
            {oferta.etiqueta}
          </span>
        </div>

        <div className="flex w-full flex-col items-start gap-3">
          <h1 className="w-full text-2xl leading-tight font-bold tracking-[-0.6px] text-white sm:text-4xl lg:text-5xl lg:tracking-[-1.2px]">
            <Link to={`/producto/${oferta.id}`}>
              {oferta.tituloBlanco}
              <span className="text-brand-light">{oferta.tituloDestacado}</span>
            </Link>
          </h1>
          {/* <div className="w-full max-h-20 overflow-y-auto pr-3 text-sm leading-relaxed text-slate-300 sm:max-h-24 sm:text-base [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
            <p>{oferta.descripcion}</p>
          </div> */}
        </div>

        <div className="mt-auto flex flex-wrap items-end gap-3">
          <span className="text-2xl font-bold text-white sm:text-3xl">
            {priceFormatter.format(oferta.precio)}
          </span>
          <span className="pb-0.5 text-sm text-slate-400 line-through">
            {priceFormatter.format(oferta.precioOriginal)}
          </span>
          <span className="rounded-xs border border-rose-500/30 bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-300">
            {porcentaje > 0 && `-${porcentaje}% `}Ahorra {priceFormatter.format(ahorro)}
          </span>
        </div>
      </div>

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={anterior}
            aria-label="Anterior"
            className="absolute bottom-4 left-6 z-2 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:top-1/2 sm:bottom-auto sm:left-4 sm:size-10 sm:-translate-y-1/2 lg:top-52.5 lg:left-6 lg:translate-y-0"
          >
            <Icon name="chevron_left" className="text-[18px]! text-white" />
          </button>
          <button
            type="button"
            onClick={siguiente}
            aria-label="Siguiente"
            className="absolute bottom-4 left-17 z-2 flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20 sm:top-1/2 sm:right-4 sm:bottom-auto sm:left-auto sm:size-10 sm:-translate-y-1/2 lg:top-52.5 lg:right-6 lg:translate-y-0"
          >
            <Icon name="chevron_right" className="text-[18px]! text-white" />
          </button>
        </>
      )}

      <div className="absolute right-6 bottom-6 z-2 flex items-center gap-2">
        {ofertas.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir a la oferta ${i + 1}`}
            onClick={() => setIndice(i)}
            className={`h-1 cursor-pointer rounded-xs ${i === actual ? 'w-6 bg-white' : 'w-2 bg-white/30'}`}
          />
        ))}
      </div>
    </section>
  );
}
