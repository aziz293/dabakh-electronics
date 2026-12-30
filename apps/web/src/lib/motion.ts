import type { PointerEvent } from 'react';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Relief : incline l'élément .tilt contenu dans la zone survolée. Souris seulement.
 * On écrit des variables CSS plutôt qu'un état React, pour ne rien recalculer à chaque mouvement.
 */
export const tilt = {
  onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse') return;
    const target = event.currentTarget.querySelector<HTMLElement>('.tilt');
    if (!target) return;
    // offsetWidth ignore l'inclinaison en cours, donc la mesure reste stable.
    const box = (target.offsetParent ?? event.currentTarget).getBoundingClientRect();
    const limit = (value: number) => Math.min(1, Math.max(0, value));
    const x = limit((event.clientX - box.left - target.offsetLeft) / target.offsetWidth);
    const y = limit((event.clientY - box.top - target.offsetTop) / target.offsetHeight);
    target.style.setProperty('--x', String(x));
    target.style.setProperty('--y', String(y));
    target.dataset.on = '';
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    const target = event.currentTarget.querySelector<HTMLElement>('.tilt');
    if (!target) return;
    delete target.dataset.on;
    target.style.removeProperty('--x');
    target.style.removeProperty('--y');
  },
};

/** Fait glisser une copie du produit vers le panier, ou vers le message de confirmation si le panier est hors de l'écran. */
export function flyToCart(button: Element) {
  const visual = (button.closest('article, td, th') ?? document.getElementById('fiche'))?.querySelector<HTMLElement>('.tilt');
  const cart = document.querySelector('[data-cart]');
  if (!visual || !cart || calm()) return;
  const from = visual.getBoundingClientRect();
  const icon = cart.getBoundingClientRect();
  const visible = icon.bottom > 0 && icon.top < innerHeight;
  const end = visible ? { x: icon.left + icon.width / 2, y: icon.top + icon.height / 2 } : { x: innerWidth < 640 ? innerWidth / 2 : innerWidth - 230, y: innerHeight - 44 };

  const size = Math.min(from.width, 220);
  const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const copy = visual.cloneNode(true) as HTMLElement;
  delete copy.dataset.on;
  copy.removeAttribute('style');
  copy.style.background = visual.style.background;
  Object.assign(copy.style, { width: `${size}px`, height: `${size}px`, borderRadius: '24px' });
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.dataset.fly = '';
  Object.assign(box.style, { position: 'fixed', left: `${start.x - size / 2}px`, top: `${start.y - size / 2}px`, zIndex: '60', pointerEvents: 'none' });
  box.append(copy);
  document.body.append(box);

  // L'horizontale et la verticale ont des rythmes différents : la trajectoire se courbe.
  const timing = { duration: 650, fill: 'forwards' } as const;
  const rising = end.y < start.y;
  box.animate([{ translate: '0 0' }, { translate: `${end.x - start.x}px 0` }], { ...timing, easing: rising ? 'cubic-bezier(.5,0,.8,.6)' : 'cubic-bezier(.2,.5,.5,1)' });
  copy.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.8 }, { transform: `translateY(${end.y - start.y}px) scale(.1)`, opacity: 0.3 }], { ...timing, easing: rising ? 'cubic-bezier(.2,.5,.5,1)' : 'cubic-bezier(.5,0,.8,.6)' });
  // Une minuterie plutôt que la fin de l'animation : la copie disparaît même si l'onglet passe en arrière-plan.
  setTimeout(() => {
    box.remove();
    if (visible) cart.animate([{ scale: 1 }, { scale: 1.3 }, { scale: 0.92 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
  }, 650);
}

/** Fait monter l'élément quand il entre à l'écran, une seule fois. Rien n'est masqué au départ : sans JavaScript, la page est complète. */
export function revealOnScroll(element: Element, delay = 0) {
  if (calm()) return;
  let first = true;
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      observer.disconnect();
      // Déjà visible à l'ouverture de la page : on ne le fait pas clignoter.
      if (!first) element.animate([{ opacity: 0, translate: '0 32px' }, { opacity: 1, translate: '0 0' }], { duration: 650, delay, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
    }
    first = false;
  });
  observer.observe(element);
  return () => observer.disconnect();
}
