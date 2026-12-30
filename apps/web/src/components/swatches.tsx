'use client';

import type { ProductColor } from '@/lib/types';

/** Pastilles de couleur. Une couleur indisponible reste visible, barrée. */
export function Swatches({ colors, value, onChange, small = false }: { colors: ProductColor[]; value?: string; onChange: (id: string) => void; small?: boolean }) {
  return (
    <div role="group" aria-label="Couleur" className={`flex flex-wrap ${small ? '-ml-1.5' : '-ml-1 gap-1'}`}>
      {colors.map(({ id, name, hex, available }) => (
        <button key={id} type="button" onClick={() => onChange(id)} aria-pressed={id === value} aria-label={available ? name : `${name}, indisponible`} title={available ? name : `${name}, indisponible`} className={`group/dot grid place-items-center rounded-full ${small ? 'size-8' : 'size-12'}`}>
          <span className={`relative overflow-hidden rounded-full ring-1 ring-ink/25 ring-inset outline-2 outline-offset-2 outline-transparent transition-[outline-color,scale] group-hover/dot:outline-line group-active/dot:scale-85 group-aria-pressed/dot:outline-green ${small ? 'size-4.5' : 'size-8'} ${available ? '' : 'opacity-55'}`} style={{ background: hex }}>
            {!available && <span className="absolute top-1/2 left-1/2 h-[2px] w-[150%] -translate-1/2 rotate-45 bg-white shadow-[0_0_0_1px_var(--color-ink)]" />}
          </span>
        </button>
      ))}
    </div>
  );
}
