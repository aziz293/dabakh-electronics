import { Header, StreamableFile, applyDecorators } from '@nestjs/common';

/** Affiche le PDF dans le navigateur, avec un nom de fichier clair à l'enregistrement. */
export const pdfFile = (name: string, data: Buffer) => new StreamableFile(data, { type: 'application/pdf', disposition: `inline; filename="${name}"`, length: data.length });

/** En-têtes communs aux PDF : jamais dans les moteurs de recherche ni dans un cache partagé. */
export const PdfHeaders = () => applyDecorators(Header('X-Robots-Tag', 'noindex'), Header('Cache-Control', 'private, no-store'));
