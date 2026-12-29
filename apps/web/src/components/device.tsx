/**
 * Illustrations maison, affichées tant qu'un produit n'a pas de photo.
 * Les éléments .screen s'allument quand un parent porte la classe .power-on.
 */
const DARK = '#14201C';
const EDGE = { stroke: '#06382A', strokeOpacity: 0.18, strokeWidth: 1 };

/** 65 % de la couleur du produit, 35 % de vert. Calculé ici : les images de partage ne connaissent pas color-mix. */
function mix(color: string) {
  const hex = /^#[\da-f]{3}$/i.test(color) ? color.replace(/[\da-f]/gi, '$&$&') : color;
  const green = [0x2f, 0x8a, 0x6d];
  return `rgb(${green.map((part, i) => Math.round((parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) || 0) * 0.65 + part * 0.35)).join(',')})`;
}

function Wallpaper({ x, y, w, h, r, color }: { x: number; y: number; w: number; h: number; r: number; color: string }) {
  // Un fond d'écran dessiné avec le motif « power » de la marque, recadré par l'écran.
  const size = Math.max(w, h);
  // Sans useId : ce composant sert aussi à créer les images de partage. Deux écrans de même taille ont le même masque.
  const id = `ecran-${w}-${h}-${r}`;
  return (
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="screen">
      <rect width={w} height={h} rx={r} fill="#0A5C46" />
      <clipPath id={id}><rect width={w} height={h} rx={r} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <circle cx={w * 0.78} cy={h * 0.8} r={size * 0.42} fill={mix(color)} />
        <circle cx={w * 0.78} cy={h * 0.8} r={size * 0.25} fill="#FFB914" />
        <circle cx={w * 0.78} cy={h * 0.8} r={size * 0.11} fill="#FFE3A0" />
      </g>
    </svg>
  );
}

const drawings: Record<string, (color: string) => React.ReactNode> = {
  phone: (c) => (
    <>
      <rect x="40" y="22" width="80" height="160" rx="16" fill={c} {...EDGE} />
      <rect x="47" y="29" width="30" height="42" rx="11" fill="#000" fillOpacity=".16" />
      <circle cx="62" cy="41" r="7.5" fill={DARK} /><circle cx="62" cy="59" r="7.5" fill={DARK} />
      <circle cx="60" cy="39" r="2" fill="#fff" fillOpacity=".55" /><circle cx="60" cy="57" r="2" fill="#fff" fillOpacity=".55" />
      <rect x="82" y="16" width="82" height="168" rx="17" fill={DARK} />
      <Wallpaper x={86} y={20} w={74} h={160} r={13} color={c} />
      <rect x="112" y="26" width="22" height="6" rx="3" fill={DARK} />
      <g className="screen" fill="#fff"><rect x="96" y="50" width="38" height="7" rx="3.5" /><rect x="96" y="62" width="24" height="4" rx="2" fillOpacity=".6" /></g>
    </>
  ),
  laptop: (c) => (
    <>
      <rect x="31" y="42" width="138" height="98" rx="8" fill={DARK} />
      <Wallpaper x={36} y={47} w={128} h={86} r={4} color={c} />
      <g className="screen"><rect x="46" y="58" width="52" height="34" rx="4" fill="#fff" fillOpacity=".92" /><rect x="52" y="65" width="28" height="4" rx="2" fill="#0A5C46" /><rect x="52" y="73" width="38" height="3" rx="1.5" fill="#B9CCC4" /><rect x="52" y="80" width="32" height="3" rx="1.5" fill="#B9CCC4" /></g>
      <path d="M10 139h180v4a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10Z" fill={c} {...EDGE} />
      <path d="M82 139h36a5 5 0 0 1-5 5H87a5 5 0 0 1-5-5Z" fill="#000" fillOpacity=".22" />
    </>
  ),
  desktop: (c) => (
    <>
      <path d="M62 126h24v20H62zM48 146h52a4 4 0 0 1 4 4v3H44v-3a4 4 0 0 1 4-4Z" fill="#7D8B85" />
      <rect x="12" y="46" width="122" height="82" rx="7" fill={DARK} />
      <Wallpaper x={17} y={51} w={112} h={72} r={3} color="#2D8C79" />
      <rect x="142" y="40" width="46" height="113" rx="6" fill={c} {...EDGE} />
      <circle cx="165" cy="54" r="5" fill="none" stroke="#FFB914" strokeWidth="2" className="screen" />
      <g stroke="#fff" strokeOpacity=".28" strokeWidth="2.5" strokeLinecap="round"><path d="M152 76h26M152 85h26M152 94h26M152 103h26M152 112h26M152 121h26" /></g>
    </>
  ),
  tablet: (c) => (
    <>
      <rect x="34" y="20" width="118" height="160" rx="14" fill={c} {...EDGE} />
      <rect x="38" y="24" width="110" height="152" rx="11" fill={DARK} />
      <Wallpaper x={43} y={30} w={100} h={140} r={6} color={c} />
      <g className="screen" fill="#fff"><rect x="54" y="46" width="46" height="8" rx="4" /><rect x="54" y="60" width="30" height="5" rx="2.5" fillOpacity=".6" /></g>
      <path d="M163 44a5 5 0 0 1 10 0v112l-5 14-5-14Z" fill="#fff" {...EDGE} /><path d="m165.5 163 2.5 7 2.5-7Z" fill={DARK} />
    </>
  ),
  headphones: (c) => (
    <>
      <path d="M46 116v-16a54 54 0 0 1 108 0v16" fill="none" stroke={c} strokeWidth="13" strokeLinecap="round" />
      <path d="M62 62a54 54 0 0 1 76 0" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="4" strokeLinecap="round" />
      <rect x="54" y="104" width="22" height="62" rx="11" fill="#6B7772" /><rect x="124" y="104" width="22" height="62" rx="11" fill="#6B7772" />
      <rect x="30" y="100" width="34" height="70" rx="17" fill={c} {...EDGE} /><rect x="136" y="100" width="34" height="70" rx="17" fill={c} {...EDGE} />
      <circle cx="47" cy="156" r="3" fill="#FFB914" className="screen" />
    </>
  ),
  earbuds: (c) => (
    <>
      {[[62, 0], [138, 1]].map(([x, flip]) => (
        <g key={x} transform={`translate(${x} 48)${flip ? ' scale(-1 1)' : ''}`}>
          <rect x="4" y="0" width="13" height="52" rx="6.5" fill={c} {...EDGE} /><circle r="19" fill={c} {...EDGE} />
          <ellipse cx="-13" cy="3" rx="8" ry="10" fill="#C3CFCA" /><rect x="7" y="-7" width="4" height="13" rx="2" fill={DARK} />
        </g>
      ))}
      <rect x="44" y="102" width="112" height="74" rx="32" fill={c} {...EDGE} />
      <path d="M44.5 128h111" stroke="#06382A" strokeOpacity=".22" strokeWidth="2" /><circle cx="100" cy="142" r="3.5" fill="#FFB914" className="screen" />
    </>
  ),
  speaker: (c) => (
    <>
      <rect x="18" y="62" width="164" height="78" rx="39" fill={c} {...EDGE} />
      <g stroke="#000" strokeOpacity=".16" strokeWidth="5" strokeLinecap="round" strokeDasharray=".1 9"><path d="M50 76h102M46 86h110M50 96h102M46 106h110M50 116h102M58 126h88" /></g>
      <rect x="18" y="62" width="25" height="78" rx="12.5" fill={DARK} /><rect x="157" y="62" width="25" height="78" rx="12.5" fill={DARK} />
      <rect x="74" y="88" width="52" height="26" rx="13" fill={DARK} /><circle cx="100" cy="101" r="5" fill="#FFB914" className="screen" />
      <path d="M62 140h18l-3 9H65ZM120 140h18l-3 9h-12Z" fill={DARK} />
    </>
  ),
  watch: (c) => (
    <>
      <path d="M72 62 78 16a8 8 0 0 1 8-7h28a8 8 0 0 1 8 7l6 46ZM72 138l6 46a8 8 0 0 0 8 7h28a8 8 0 0 0 8-7l6-46Z" fill={c} {...EDGE} />
      <rect x="54" y="48" width="92" height="104" rx="28" fill="#A9B5B0" /><rect x="144" y="84" width="8" height="24" rx="4" fill="#7D8B85" />
      <rect x="58" y="52" width="84" height="96" rx="24" fill={DARK} />
      <g className="screen" fill="none" strokeWidth="8" strokeLinecap="round"><circle cx="100" cy="100" r="29" stroke="#fff" strokeOpacity=".14" /><path d="M100 71a29 29 0 1 1-27 18" stroke="#FFB914" /><circle cx="100" cy="100" r="16" stroke="#fff" strokeOpacity=".14" /><path d="M100 84a16 16 0 0 1 9 29" stroke="#4FC19C" /></g>
    </>
  ),
  tv: (c) => (
    <>
      <path d="m44 146-8 16M156 146l8 16" stroke={DARK} strokeWidth="6" strokeLinecap="round" />
      <rect x="6" y="38" width="188" height="110" rx="5" fill={DARK} />
      <Wallpaper x={9} y={41} w={182} h={102} r={3} color={c} />
      <g className="screen"><rect x="22" y="60" width="62" height="11" rx="5.5" fill="#fff" /><rect x="22" y="78" width="42" height="6" rx="3" fill="#fff" fillOpacity=".6" /><rect x="22" y="96" width="34" height="14" rx="7" fill="#FFB914" /></g>
    </>
  ),
  console: (c) => (
    <>
      <path d="M58 20h16v150H58z" fill={DARK} />
      <path d="M44 18c10-5 18-2 18 6v142c0 8-6 10-14 8-5-1-8-4-8-9V26c0-4 1-6 4-8ZM88 18c-10-5-18-2-18 6v142c0 8 6 10 14 8 5-1 8-4 8-9V26c0-4-1-6-4-8Z" fill={c} {...EDGE} />
      <path d="M66 34v96" stroke="#FFB914" strokeWidth="2.5" className="screen" />
      <path d="M112 106c8-5 16-3 20 0h16c4-3 12-5 20 0 12 9 20 42 17 56-2 10-13 11-18 3l-10-16h-34l-10 16c-5 8-16 7-18-3-3-14 5-47 17-56Z" fill={c} {...EDGE} />
      <path d="M128 104h24l-3 22h-18Z" fill="#DDE6E2" {...EDGE} /><circle cx="128" cy="138" r="7" fill={DARK} /><circle cx="152" cy="138" r="7" fill={DARK} />
      <path d="M115 115v12M109 121h12" stroke={DARK} strokeWidth="4" strokeLinecap="round" /><g fill={DARK}><circle cx="166" cy="115" r="2.5" /><circle cx="166" cy="127" r="2.5" /><circle cx="160" cy="121" r="2.5" /><circle cx="172" cy="121" r="2.5" /></g>
    </>
  ),
  charger: (c) => (
    <>
      <path d="M76 22v30M112 22v30" stroke="#8D9A95" strokeWidth="9" strokeLinecap="round" />
      <rect x="48" y="46" width="92" height="98" rx="20" fill={c} {...EDGE} />
      <rect x="66" y="66" width="56" height="10" rx="5" fill={DARK} /><rect x="66" y="84" width="56" height="10" rx="5" fill={DARK} /><rect x="72" y="104" width="44" height="17" rx="3" fill={DARK} />
      <circle cx="94" cy="132" r="2.5" fill="#FFB914" className="screen" />
      <path d="M122 71h22c22 0 22 28 22 44v16c0 26-18 40-44 40H66" fill="none" stroke="#0A5C46" strokeWidth="6" strokeLinecap="round" /><rect x="42" y="163" width="28" height="16" rx="5" fill="#0A5C46" /><rect x="32" y="167" width="12" height="8" rx="3" fill="#8D9A95" />
    </>
  ),
  powerbank: (c) => (
    <>
      <rect x="52" y="22" width="82" height="152" rx="18" fill={c} {...EDGE} /><rect x="57" y="27" width="72" height="142" rx="14" fill="none" stroke="#fff" strokeOpacity=".14" strokeWidth="2" />
      <rect x="70" y="42" width="46" height="26" rx="8" fill="#000" fillOpacity=".5" /><text x="93" y="60.5" textAnchor="middle" fontSize="16" fontWeight="600" fill="#FFB914" fontFamily="Outfit Variable, sans-serif" className="screen">98%</text>
      <path d="M96 100 82 126h12l-4 22 16-28H94Z" fill="#fff" fillOpacity=".85" />
      <path d="M112 22v-4c0-10 10-10 20-10 22 0 28 14 28 32v88" fill="none" stroke="#FFB914" strokeWidth="6" strokeLinecap="round" /><rect x="152" y="126" width="16" height="26" rx="5" fill="#FFB914" /><rect x="156" y="150" width="8" height="12" rx="3" fill="#8D9A95" />
    </>
  ),
  mouse: (c) => (
    <>
      <path d="M68 40c14-16 50-16 66 2 16 20 20 60 14 92-5 28-24 46-48 46-20 0-36-12-42-28-4-10-16-12-18-26-2-12 10-20 12-34 2-18 4-38 16-52Z" fill={c} {...EDGE} />
      <path d="M102 28v64M58 92c26 8 62 8 91-2" fill="none" stroke="#000" strokeOpacity=".3" strokeWidth="2.5" />
      <rect x="93" y="46" width="18" height="34" rx="9" fill="#A9B5B0" /><path d="M95 56h14M95 63h14M95 70h14" stroke={DARK} strokeOpacity=".5" strokeWidth="2" />
      <rect x="50" y="108" width="10" height="28" rx="5" fill="#A9B5B0" transform="rotate(10 55 122)" /><circle cx="102" cy="104" r="3" fill="#FFB914" className="screen" />
    </>
  ),
  keyboard: (c) => (
    <>
      <rect x="8" y="62" width="184" height="82" rx="16" fill={c} {...EDGE} />
      <g fill="#fff" fillOpacity=".88">
        {[0, 1, 2].flatMap((row) => Array.from({ length: 11 }, (_, i) => <circle key={`${row}-${i}`} cx={25 + i * 15} cy={78 + row * 16} r="6" fill={row === 0 && i === 0 ? '#FFB914' : undefined} />))}
        <circle cx="25" cy="127" r="6" /><circle cx="40" cy="127" r="6" /><rect x="51" y="121" width="83" height="12" rx="6" /><circle cx="145" cy="127" r="6" /><circle cx="160" cy="127" r="6" /><circle cx="175" cy="127" r="6" />
      </g>
    </>
  ),
};

export function Device({ kind, color, className }: { kind: string; color: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      {(drawings[kind] ?? drawings.phone)(color)}
    </svg>
  );
}
