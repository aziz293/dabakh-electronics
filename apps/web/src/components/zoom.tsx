'use client';

import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const SCALE = 2.5;

/** Photo en plein écran. Un clic agrandit à l'endroit visé ; on se déplace à la souris ou au doigt. */
export function Zoom({ images, name, current, onChange, onClose }: { images: string[]; name: string; current: number; onChange: (index: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<{ x: number; y: number } | null>(null);
  const zoomed = target !== null;

  useEffect(() => {
    dialog.current?.showModal();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = overflow; };
  }, []);

  // Place le point visé sous le pointeur une fois la photo agrandie.
  useEffect(() => { if (target) scrollTo(target.x, target.y); }, [target]);

  function scrollTo(x: number, y: number) {
    const box = area.current;
    box?.scrollTo({ left: x * (box.scrollWidth - box.clientWidth), top: y * (box.scrollHeight - box.clientHeight), behavior: 'instant' });
  }
  function point(event: React.MouseEvent) {
    const box = area.current!.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  }
  function go(step: number) {
    setTarget(null);
    onChange((current + step + images.length) % images.length);
  }

  const round = 'grid size-12 place-items-center rounded-full bg-white text-ink shadow-md hover:bg-forest hover:text-white';
  return (
    <dialog
      ref={dialog} aria-label={`Photos de ${name}`} onClose={onClose}
      onKeyDown={(event) => { if (images.length > 1 && event.key === 'ArrowRight') go(1); if (images.length > 1 && event.key === 'ArrowLeft') go(-1); }}
      className="zoom m-0 h-dvh max-h-none w-screen max-w-none bg-white"
    >
      <div ref={area} className="absolute inset-0 grid overflow-auto overscroll-contain" onPointerMove={(event) => { if (zoomed && event.pointerType === 'mouse') { const { x, y } = point(event); scrollTo(x, y); } }}>
        <button
          type="button" onClick={(event) => setTarget(zoomed ? null : event.detail ? point(event) : { x: 0.5, y: 0.5 })}
          aria-label={zoomed ? 'Réduire la photo' : 'Agrandir la photo'} className={`relative m-auto block aspect-square ${zoomed ? 'cursor-zoom-out!' : 'cursor-zoom-in!'}`}
          style={{ width: `calc(min(100vw, 100dvh) * ${zoomed ? SCALE : 1})` }}
        >
          <Image key={images[current]} src={images[current]} alt={`${name}, photo ${current + 1}`} fill sizes={zoomed ? '250vmin' : '100vmin'} className="object-contain" />
        </button>
      </div>
      <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer" className={`${round} absolute top-4 right-4`}><X className="size-5" /></button>
      {images.length > 1 && (
        <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-3">
          <button type="button" onClick={() => go(-1)} aria-label="Photo précédente" className={round}><ChevronLeft className="size-5" /></button>
          <span className="rounded-full bg-white px-3 py-1 tabular-nums shadow-md" aria-live="polite">{current + 1} / {images.length}</span>
          <button type="button" onClick={() => go(1)} aria-label="Photo suivante" className={round}><ChevronRight className="size-5" /></button>
        </div>
      )}
    </dialog>
  );
}
