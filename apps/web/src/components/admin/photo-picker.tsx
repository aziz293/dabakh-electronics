'use client';

import { ImagePlus, X } from 'lucide-react';
import { useState } from 'react';
import { request } from '@/lib/client';
import { FormError } from '../field';

const MAX = 8;

export function PhotoPicker({ images, onChange, onBusy, name = 'Photo' }: { images: string[]; onChange: (update: (current: string[]) => string[]) => void; onBusy: (change: 1 | -1) => void; name?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    onBusy(1);
    setError('');
    try {
      for (const file of [...files].slice(0, MAX - images.length)) {
        const body = new FormData();
        body.append('file', file);
        const { url } = await request<{ url: string }>('/admin/uploads', { method: 'POST', body });
        onChange((current) => [...current, url]);
      }
    } catch (cause) { setError((cause as Error).message); }
    setBusy(false);
    onBusy(-1);
  }

  return (
    <>
      <div className="flex flex-wrap gap-3">
        {images.map((image, i) => (
          <div key={image} className="relative size-28 rounded-xl border border-line bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={`${name} ${i + 1}`} className="size-full rounded-xl object-contain" />
            <button type="button" onClick={() => onChange((current) => current.filter((other) => other !== image))} aria-label={`Retirer : ${name} ${i + 1}`} className="absolute -top-2 -right-2 grid size-8 place-items-center rounded-full bg-forest text-white hover:bg-alert"><X className="size-4" /></button>
          </div>
        ))}
        {images.length < MAX && <label className="grid size-28 place-items-center rounded-xl border-2 border-dashed border-line text-center text-sm text-muted hover:border-green hover:text-green has-focus-visible:border-green"><span><ImagePlus className="mx-auto mb-1 size-6" aria-hidden />{busy ? 'Envoi…' : 'Ajouter'}</span><input type="file" aria-label={`Ajouter : ${name}`} accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={(event) => { upload(event.target.files); event.target.value = ''; }} /></label>}
      </div>
      <FormError message={error} />
    </>
  );
}
