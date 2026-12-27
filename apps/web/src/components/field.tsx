import { useId } from 'react';

type Props = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string };

export function Field({ label, hint, className = '', ...input }: Props) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">{label}</label>
      <input id={id} className="field" aria-describedby={hint ? `${id}-aide` : undefined} {...input} />
      {hint && <p id={`${id}-aide`} className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return <div role="alert">{message && <p className="mt-4 rounded-xl bg-alert/8 px-4 py-3 text-alert">{message}</p>}</div>;
}
