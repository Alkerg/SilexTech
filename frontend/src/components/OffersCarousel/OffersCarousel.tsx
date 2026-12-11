import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import fondoOferta from '../../assets/landing/fondo-imag.jpg';
import Icon from '../../shared/Icon/Icon';
import { priceFormatter } from '../../shared/priceFormatter';
import type { Banner, ProductoConCategoria } from '../../types/database';

function EnlaceSlide({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  if (/^https?:\/\//i.test(to)) {
    return (
      <a href={to} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

interface Slide {
  key: string;
  etiqueta: string;
  tituloBlanco: string;
  tituloDestacado: string;
  enlace: string;
  imagen: string;
  precio?: number;
  precioOriginal?: number;
}

const INTERVALO_MS = 6000;

function dividirTitulo(titulo: string) {
  const palabras = titulo.trim().split(/\s+/);
  const destacado = palabras.pop() ?? '';
  return {
    tituloBlanco: palabras.length ? `${palabras.join(' ')} ` : '',
    tituloDestacado: destacado,
  };
}

function aSlideBanner(b: Banner): Slide {
  return {
    key: `banner-${b.id}`,
    etiqueta: 'Destacado',
    ...dividirTitulo(b.titulo),
    enlace: b.enlace || '/search',
    imagen: b.imagen || fondoOferta,
  };
}

function aSlideOferta(p: ProductoConCategoria): Slide {
  return {
    key: `oferta-${p.id}`,
    etiqueta: 'Oferta Especial por Tiempo Limitado',
    ...dividirTitulo(p.titulo),
    enlace: `/producto/${p.id}`,
    imagen: p.imagen_url ?? fondoOferta,
    precio: p.precio_oferta ?? p.precio,
    precioOriginal: p.precio,
  };
}

export default function OffersCarousel({
  banners = [],
  productos,
}: {
  banners?: Banner[];
  productos: ProductoConCategoria[];
}) {
  const ofertasValidas = productos.filter(
    (p) => p.en_oferta && p.precio_oferta !== null && p.precio_oferta < p.precio
  );
  const ofertasSeleccionadas = ofertasValidas
    .filter((p) => p.en_carrusel)
    .sort((a, b) => (a.orden_carrusel ?? 0) - (b.orden_carrusel ?? 0) || a.id - b.id);

  const slidesConfigurados: Slide[] = [
    ...banners.map(aSlideBanner),
    ...ofertasSeleccionadas.map(aSlideOferta),
  ];

  const slides: Slide[] =
    slidesConfigurados.length > 0 ? slidesConfigurados : ofertasValidas.map(aSlideOferta);

  const total = slides.length;
  const [indice, setIndice] = useState(0);

  // Avance automático; se reinicia cada vez que el usuario cambia de slide.
  useEffect(() => {
    if (total < 2) return;
    const t = setTimeout(() => setIndice((i) => (i + 1) % total), INTERVALO_MS);
    return () => clearTimeout(t);
  }, [indice, total]);

  if (total === 0) return null;

  const actual = indice % total;
  const slide = slides[actual];
  const anterior = () => setIndice((actual - 1 + total) % total);
  const siguiente = () => setIndice((actual + 1) % total);

  const tienePrecio = slide.precio !== undefined && slide.precioOriginal !== undefined;
  const ahorro = tienePrecio ? slide.precioOriginal! - slide.precio! : 0;
  const porcentaje =
    tienePrecio && slide.precioOriginal! > 0 ? Math.round((ahorro / slide.precioOriginal!) * 100) : 0;

  return (
    <section className="relative flex min-h-80 w-full overflow-hidden rounded-2xl bg-slate-950 sm:min-h-96 lg:h-115">
      <img
        src={slide.imagen}
        alt=""
        className="absolute inset-0 size-full object-cover opacity-40 lg:inset-x-0 lg:-top-25.25 lg:h-165.75"
      />
      <div className="absolute inset-0 bg-linear-to-r from-slate-950 from-0% via-slate-950/80 via-50% to-transparent to-100%" />

      <div className="relative z-1 flex w-full flex-col items-start gap-4 px-6 pt-8 pb-16 sm:gap-5 sm:px-16 sm:py-10 sm:pb-14 lg:absolute lg:top-1 lg:bottom-0 lg:left-0 lg:w-2xl lg:max-w-full lg:gap-6 lg:px-20 lg:py-12 lg:pb-16">
        <div className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-rose-600" />
          <span className="text-xs font-semibold tracking-[1.2px] text-rose-300 uppercase">
            {slide.etiqueta}
          </span>
        </div>

        <div className="flex w-full flex-col items-start gap-3">
          <h1 className="w-full text-2xl leading-tight font-bold tracking-[-0.6px] text-white sm:text-4xl lg:text-5xl lg:tracking-[-1.2px]">
            <EnlaceSlide to={slide.enlace}>
              {slide.tituloBlanco}
              <span className="text-brand-light">{slide.tituloDestacado}</span>
            </EnlaceSlide>
          </h1>
        </div>

        {tienePrecio ? (
          <div className="mt-auto flex flex-wrap items-end gap-3">
            <span className="text-2xl font-bold text-white sm:text-3xl">
              {priceFormatter.format(slide.precio!)}
            </span>
            <span className="pb-0.5 text-sm text-slate-400 line-through">
              {priceFormatter.format(slide.precioOriginal!)}
            </span>
            <span className="rounded-xs border border-rose-500/30 bg-rose-500/20 px-2 py-0.5 text-xs font-semibold text-rose-300">
              {porcentaje > 0 && `-${porcentaje}% `}Ahorra {priceFormatter.format(ahorro)}
            </span>
          </div>
        ) : (
          <EnlaceSlide
            to={slide.enlace}
            className="mt-auto inline-flex items-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white transition-all hover:brightness-110"
          >
            Ver más
            <Icon name="arrow_forward" className="text-base!" />
          </EnlaceSlide>
        )}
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
        {slides.map((s, i) => (
          <button
            key={s.key}
            type="button"
            aria-label={`Ir al elemento ${i + 1}`}
            onClick={() => setIndice(i)}
            className={`h-1 cursor-pointer rounded-xs ${i === actual ? 'w-6 bg-white' : 'w-2 bg-white/30'}`}
          />
        ))}
      </div>
    </section>
  );
}
