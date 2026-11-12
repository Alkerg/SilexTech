import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import fondoOferta from '../../assets/landing/fondo-imag.jpg';
import Icon from '../../shared/Icon/Icon';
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

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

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
    <section className="relative h-115 w-full overflow-hidden rounded-2xl bg-slate-950">
      <img
        src={oferta.imagen}
        alt=""
        className="absolute inset-x-0 -top-25.25 h-165.75 w-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-linear-to-r from-slate-950 from-0% via-slate-950/80 via-50% to-transparent to-100%" />

      <div className="absolute top-1 left-0 flex w-2xl max-w-full flex-col items-start gap-6 px-20 py-12">
        <div className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-rose-600" />
          <span className="text-xs font-semibold tracking-[1.2px] text-rose-300 uppercase">
            {oferta.etiqueta}
          </span>
        </div>

        <div className="flex w-full flex-col items-start gap-3">
          <h1 className="w-full text-5xl leading-tight font-bold tracking-[-1.2px] text-white">
            <Link to={`/producto/${oferta.id}`}>
              {oferta.tituloBlanco}
              <span className="text-brand-light">{oferta.tituloDestacado}</span>
            </Link>
          </h1>
          <div className="w-full max-h-24 overflow-y-auto pr-3 text-base leading-relaxed text-slate-300 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.2)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/20 hover:[&::-webkit-scrollbar-thumb]:bg-white/40">
            <p>{oferta.descripcion}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <span className="text-3xl font-bold text-white">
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
            className="absolute top-52.5 left-6 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <Icon name="chevron_left" className="text-[18px]! text-white" />
          </button>
          <button
            type="button"
            onClick={siguiente}
            aria-label="Siguiente"
            className="absolute top-52.5 right-6 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <Icon name="chevron_right" className="text-[18px]! text-white" />
          </button>
        </>
      )}

      <div className="absolute right-6 bottom-6 flex items-center gap-2">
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
