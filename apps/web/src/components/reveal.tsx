'use client';

import { useCallback } from 'react';
import { revealOnScroll } from '@/lib/motion';

/** delay décale les éléments d'une même rangée, en millisecondes. */
export function Reveal({ as: Tag = 'div', delay = 0, ...props }: { as?: 'div' | 'li' | 'section'; delay?: number } & React.HTMLAttributes<HTMLElement>) {
  const ref = useCallback((element: HTMLElement | null) => (element ? revealOnScroll(element, delay) : undefined), [delay]);
  return <Tag ref={ref as React.Ref<never>} {...props} />;
}
