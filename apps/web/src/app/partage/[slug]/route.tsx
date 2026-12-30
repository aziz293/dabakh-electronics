import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import sharp from 'sharp';
import { Device } from '@/components/device';
import { discount, terms } from '@/lib/format';
import { api, API } from '@/lib/server';
import { site } from '@/lib/site';
import type { ProductSheet } from '@/lib/types';
import { mainPhoto, priceFrom } from '@/lib/variants';

const font = (name: string) => readFile(join(process.cwd(), 'assets', name));
const png = (data: Buffer) => `data:image/png;base64,${data.toString('base64')}`;

/** Photo du produit, ou son illustration, en PNG. */
async function visual(product: ProductSheet['product']) {
  const { illustration, color } = product;
  const main = mainPhoto(product);
  if (main) {
    try {
      const response = await fetch(API + main);
      if (response.ok) {
        const { data, info } = await sharp(Buffer.from(await response.arrayBuffer())).rotate().resize(500, 520, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
        return { photo: true, src: png(data), width: info.width, height: info.height };
      }
    } catch {
      // Photo indisponible : l'illustration prend le relais.
    }
  }
  const { renderToStaticMarkup } = await import('react-dom/server');
  const svg = renderToStaticMarkup(<Device kind={illustration} color={color} />).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="460" height="460" ');
  return { photo: false, src: png(await sharp(Buffer.from(svg)).png().toBuffer()), width: 460, height: 460 };
}

/** Image affichée quand un lien produit est partagé (WhatsApp, Facebook…). En JPEG, car WhatsApp ignore les images lourdes. */
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const found = await api<ProductSheet>(`/products/${encodeURIComponent((await params).slug)}`);
  if (!found) return new Response('Introuvable', { status: 404 });
  const { product } = found;
  const [{ photo, src, width, height }, bold, regular] = await Promise.all([visual(product), font('outfit-600.ttf'), font('outfit-400.ttf')]);

  const image = new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#06382A', color: '#fff', fontFamily: 'Outfit', fontWeight: 400 }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 610, padding: '54px 30px 54px 64px' }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <svg width="50" height="72" viewBox="336 280 462 662" fill="none" strokeLinecap="round"><path d="M464 565.5A179.5 179.5 0 1 0 661 565.5M751 327V872" stroke="#fff" strokeWidth="93" /><path d="M562.5 495.5V658" stroke="#FFB914" strokeWidth="81" /></svg>
            <div style={{ display: 'flex', fontSize: 32, fontWeight: 600, marginLeft: 20 }}>{site.name}</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto' }}>
            <div style={{ display: 'flex', fontSize: 28, opacity: 0.8 }}>{[product.brand, terms(product)].filter(Boolean).join(', ')}</div>
            <div style={{ display: 'block', lineClamp: 3, fontSize: product.name.length > 34 ? 50 : 62, fontWeight: 600, lineHeight: 1.08, letterSpacing: -1.5, marginTop: 6 }}>{product.name}</div>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 30 }}>
              <div style={{ display: 'flex', background: '#FFB914', color: '#06382A', borderRadius: 60, padding: '10px 30px 13px', fontSize: 42, fontWeight: 600 }}>{priceFrom(product)}</div>
              {product.oldPrice ? <div style={{ display: 'flex', fontSize: 34, fontWeight: 600, color: '#FFCF4B', marginLeft: 22 }}>{`-${discount(product.price, product.oldPrice)} %`}</div> : null}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', margin: 30, marginLeft: 0, borderRadius: 36, background: photo ? '#fff' : '#E3ECE7' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" width={width} height={height} />
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Outfit', data: bold, weight: 600 }, { name: 'Outfit', data: regular, weight: 400 }] },
  );
  const jpeg = await sharp(Buffer.from(await image.arrayBuffer())).jpeg({ quality: 84 }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=3600' } });
}
