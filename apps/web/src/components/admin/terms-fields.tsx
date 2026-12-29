import { CONDITION, warranty } from '@/lib/format';
import type { Condition } from '@/lib/types';

const MONTHS = [0, 1, 3, 6, 12, 18, 24, 36];

/** Choix de l'état et de la garantie. Les valeurs sont du texte, vide quand rien n'est choisi. */
export function TermsFields({ condition, months, onChange, required = false }: { condition: string; months: string; onChange: (values: { condition?: string; months?: string }) => void; required?: boolean }) {
  const options = months && !MONTHS.includes(Number(months)) ? [...MONTHS, Number(months)].toSorted((a, b) => a - b) : MONTHS;
  return (
    <>
      <label className="block"><span className="mb-1.5 block font-medium">État</span><select value={condition} onChange={(event) => onChange({ condition: event.target.value })} required={required} className="field"><option value="" disabled={required}>{required ? 'Choisir…' : 'Non précisé'}</option>{Object.entries(CONDITION).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label className="block"><span className="mb-1.5 block font-medium">Garantie</span><select value={months} onChange={(event) => onChange({ months: event.target.value })} className="field"><option value="">Non précisée</option>{options.map((value) => <option key={value} value={value}>{value ? `${value} mois` : warranty(value)}</option>)}</select></label>
    </>
  );
}

/** Valeurs du formulaire → API. */
export const termsBody = (condition: string, months: string) => ({ condition: (condition || null) as Condition | null, warrantyMonths: months === '' ? null : Number(months) });
