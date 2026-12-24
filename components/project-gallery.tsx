'use client';

import Image from 'next/image';
import { useState, type KeyboardEvent } from 'react';

const SIZES = '(max-width: 900px) 100vw, 760px';

type ProjectGalleryProps = {
  title: string;
  imageUrls: string[];
};

export function ProjectGallery({ title, imageUrls }: ProjectGalleryProps) {
  const [index, setIndex] = useState(0);
  const total = imageUrls.length;

  const wrap = (position: number) => (position + total) % total;
  const go = (step: number) => setIndex((current) => wrap(current + step));

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowRight') go(1);
    else if (event.key === 'ArrowLeft') go(-1);
    else return;
    event.preventDefault();
  }

  // As vizinhas ficam montadas e invisíveis: quando o visitante avança, a foto já foi baixada.
  const mounted = [...new Set([index, wrap(index + 1), wrap(index - 1)])];

  return (
    <section className="galeria" aria-label={`Fotos de ${title}`} onKeyDown={onKeyDown}>
      <div className="galeria-quadro">
        {mounted.map((position) => {
          const isCurrent = position === index;
          return (
            <Image
              key={imageUrls[position]}
              src={imageUrls[position]}
              alt={isCurrent ? `${title}, foto ${position + 1} de ${total}` : ''}
              aria-hidden={!isCurrent}
              fill
              sizes={SIZES}
              priority={position === 0}
              loading={position === 0 ? undefined : 'eager'}
              className={isCurrent ? 'galeria-foto galeria-foto--atual' : 'galeria-foto'}
            />
          );
        })}
        {total > 1 ? (
          <>
            <button
              type="button"
              className="galeria-botao galeria-botao--anterior"
              onClick={() => go(-1)}
              aria-label="Foto anterior"
            >
              &#10094;
            </button>
            <button
              type="button"
              className="galeria-botao galeria-botao--proxima"
              onClick={() => go(1)}
              aria-label="Próxima foto"
            >
              &#10095;
            </button>
          </>
        ) : null}
      </div>
      {total > 1 ? (
        <p className="galeria-contador" aria-live="polite">
          Foto {index + 1} de {total}
        </p>
      ) : null}
    </section>
  );
}
