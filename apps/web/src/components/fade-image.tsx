'use client';

import Image from 'next/image';
import { useState } from 'react';

/** Photo qui se fond dans la suivante : l'ancienne reste dessous jusqu'à ce que la nouvelle soit chargée. */
export function FadeImage({ src, alt, sizes }: { src: string; alt: string; sizes: string }) {
  const [shown, setShown] = useState(src);
  const [loaded, setLoaded] = useState(src);
  const changing = shown !== src;
  return (
    <>
      {changing && <Image key={shown} src={shown} alt="" fill sizes={sizes} className="object-contain" />}
      <Image key={src} src={src} alt={alt} fill sizes={sizes} onLoad={() => setLoaded(src)} onError={() => setLoaded(src)} onAnimationEnd={() => setShown(src)} className={`bg-white object-contain ${!changing ? '' : loaded === src ? 'fade' : 'opacity-0'}`} />
    </>
  );
}
