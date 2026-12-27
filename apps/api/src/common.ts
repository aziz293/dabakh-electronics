import type { TransformFnParams } from 'class-transformer';

export const trim = ({ value }: TransformFnParams) => (typeof value === 'string' ? value.trim() : value);

/** Numéro sénégalais (9 chiffres) ou numéro international précédé de +. */
export const PHONE = /^(\+[1-9]\d{7,14})$/;
export const PHONE_MESSAGE = 'Numéro de téléphone invalide. Exemple : 77 123 45 67.';

export function toPhone(raw: string): string {
  const compact = raw.replace(/[\s.\-()]/g, '').replace(/^00/, '+');
  if (/^[37]\d{8}$/.test(compact)) return `+221${compact}`;
  if (/^221[37]\d{8}$/.test(compact)) return `+${compact}`;
  return compact;
}

export const normalizePhone = ({ value }: TransformFnParams) => (typeof value === 'string' ? toPhone(value) || undefined : value);

export const withoutAccents = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function slugify(text: string): string {
  return withoutAccents(text)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
