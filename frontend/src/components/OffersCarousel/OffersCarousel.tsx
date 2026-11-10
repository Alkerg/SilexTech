import { useState } from "react";
import fondoOferta from '../../assets/landing/fondo-imag.jpg';
import Icon from "../../shared/Icon/Icon";

interface Oferta {
  etiqueta: string;
  tituloBlanco: string;
  tituloDestacado: string;
  descripcion: string;
  precio: number;
  precioOriginal: number;
  imagen: string;
}

const ofertas: Oferta[] = [
  {
    etiqueta: 'Oferta Especial por Tiempo Limitado',
    tituloBlanco: 'Apex Predator ',
    tituloDestacado: 'RTX 4090',
    descripcion:
      'Rendimiento extremo con refrigeración líquida 360mm y arquitectura de binned silicon para máxima fluidez en 4K.',
    precio: 3249,
    precioOriginal: 3899,
    imagen: fondoOferta,
  },
];

const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});


export default function OffersCarousel() {
  const [indice, setIndice] = useState(0);
  const total = ofertas.length;
  const oferta = ofertas[indice];

  const anterior = () => setIndice((i) => (i - 1 + total) % total);
  const siguiente = () => setIndice((i) => (i + 1) % total);

  return (
    <section className="relative h-[460px] w-full overflow-hidden rounded-2xl bg-slate-950">
      <img
        src={oferta.imagen}
        alt=""
        className="absolute inset-x-0 -top-[101px] h-[663px] w-full object-cover opacity-40"
      />
      <div className="absolute inset-0 bg-linear-to-r from-slate-950 from-0% via-slate-950/80 via-50% to-transparent to-100%" />

      <div className="absolute top-1 left-0 flex w-[672px] max-w-full flex-col items-start gap-6 px-20 py-12">
        <div className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-rose-600" />
          <span className="text-xs font-semibold tracking-[1.2px] text-rose-300 uppercase">
            {oferta.etiqueta}
          </span>
        </div>

        <div className="flex w-full flex-col items-start gap-3">
          <h1 className="w-full text-5xl leading-tight font-bold tracking-[-1.2px] text-white">
            {oferta.tituloBlanco}
            <span className="text-brand-light">{oferta.tituloDestacado}</span>
          </h1>
          <p className="w-full text-base leading-[1.625] text-slate-300">{oferta.descripcion}</p>
        </div>

        <div className="flex items-end gap-3">
          <span className="text-3xl font-bold text-white">
            {priceFormatter.format(oferta.precio)}
          </span>
          <span className="pb-0.5 text-sm text-slate-400 line-through">
            {priceFormatter.format(oferta.precioOriginal)}
          </span>
          <span className="rounded-xs border border-rose-500/30 bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-300">
            Ahorra {priceFormatter.format(oferta.precioOriginal - oferta.precio)}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={anterior}
        aria-label="Anterior"
        className="absolute top-[210px] left-6 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
      >
        <Icon name="chevron_left" className="text-[18px]! text-white" />
      </button>
      <button
        type="button"
        onClick={siguiente}
        aria-label="Siguiente"
        className="absolute top-[210px] right-6 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
      >
        <Icon name="chevron_right" className="text-[18px]! text-white" />
      </button>

      <div className="absolute right-6 bottom-6 flex items-center gap-2">
        {ofertas.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir a la oferta ${i + 1}`}
            onClick={() => setIndice(i)}
            className={`h-1 cursor-pointer rounded-xs ${i === indice ? 'w-6 bg-white' : 'w-2 bg-white/30'}`}
          />
        ))}
      </div>
    </section>
  );
}