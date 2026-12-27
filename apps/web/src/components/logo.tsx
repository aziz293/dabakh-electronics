/** Logo vectoriel, tracé d'après les fichiers de public/brand. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="336 280 462 662" className={className} fill="none" strokeLinecap="round" aria-hidden>
      <path d="M464 565.5A179.5 179.5 0 1 0 661 565.5M751 327V872" stroke="currentColor" strokeWidth="93" />
      <path d="M562.5 495.5V658" stroke="#FFB914" strokeWidth="81" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-3 ${dark ? 'text-white' : 'text-green'}`}>
      <Mark className="h-11 w-auto" />
      <span className="font-display leading-none">
        <span className="block text-[1.7rem] font-bold tracking-[-0.045em]">Dabakh</span>
        <span className={`mt-0.5 block text-[0.74rem] font-medium tracking-[0.13em] ${dark ? 'text-sun-soft' : 'text-ink'}`}>Electronics</span>
      </span>
    </span>
  );
}
