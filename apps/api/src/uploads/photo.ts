import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

const MAX_SIDE = 1600;

/**
 * Prépare une photo pour le site : redressée, réduite, sur fond blanc et enregistrée en JPEG.
 * sharp ne recopie pas les métadonnées : la position GPS et le modèle de l'appareil disparaissent.
 */
export async function preparePhoto(data: Buffer): Promise<Buffer> {
  // Les photos HEIC des iPhone sont reconnues pour expliquer quoi faire.
  if (/^ftyp(hei|hev|mif1|msf1)/.test(data.toString('latin1', 4, 12))) {
    throw new BadRequestException('Le format HEIC des iPhone n’est pas accepté. Exportez la photo en JPG, puis réessayez.');
  }
  const refused = new BadRequestException('Envoyez une image JPG, PNG ou WebP.');
  try {
    const image = sharp(data, { failOn: 'error', limitInputPixels: 120_000_000 });
    // Le type vient du contenu du fichier, jamais de son nom.
    if (!['jpeg', 'png', 'webp'].includes((await image.metadata()).format ?? '')) throw refused;
    return await image
      .rotate()
      .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
  } catch (cause) {
    if (cause === refused) throw refused;
    throw new BadRequestException('Cette image est illisible ou trop grande. Essayez avec une autre photo.');
  }
}
