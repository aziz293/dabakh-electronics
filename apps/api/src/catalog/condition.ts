export const CONDITIONS = ['new', 'refurbished', 'used'] as const;
export type Condition = (typeof CONDITIONS)[number];

/** Vide : à préciser. Pour la garantie, 0 veut dire « sans garantie ». */
export interface Terms {
  condition: Condition | null;
  warrantyMonths: number | null;
}

const LABELS: Record<Condition, string> = { new: 'Neuf', refurbished: 'Reconditionné', used: 'Occasion' };

export const conditionLabel = ({ condition }: Terms) => condition && LABELS[condition];
export const warrantyLabel = ({ warrantyMonths }: Terms) => (warrantyMonths === null ? null : warrantyMonths ? `${warrantyMonths} mois` : 'Sans garantie');

/** Dernier jour de garantie. Le 31 août + 6 mois donne le 28 ou 29 février, pas le 3 mars. */
export function warrantyEnd(from: Date, months: number): Date {
  const end = new Date(from);
  end.setUTCDate(1);
  end.setUTCMonth(end.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(from.getUTCDate(), lastDay));
  return end;
}
