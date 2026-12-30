'use client';

import { Plus, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { request } from '@/lib/client';
import type { Category, Product, SpecTemplates } from '@/lib/types';
import { Field, FormError } from '../field';
import { capacitiesBody, capacityDrafts, CapacityFields, capacityTotal, freezeStocks } from './capacity-fields';
import { ColorFields, colorDrafts, colorsBody } from './color-fields';
import { PhotoPicker } from './photo-picker';
import { TermsFields, termsBody } from './terms-fields';

export function ProductForm({ product, categories, templates }: { product?: Product; categories: Category[]; templates: SpecTemplates }) {
  const router = useRouter();
  const [images, setImages] = useState(product?.images ?? []);
  const [colors, setColors] = useState(() => colorDrafts(product?.colors));
  const [capacities, setCapacities] = useState(() => capacityDrafts(product?.capacities));
  const [price, setPrice] = useState(String(product?.price ?? ''));
  const [oldPrice, setOldPrice] = useState(String(product?.oldPrice ?? ''));
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [specs, setSpecs] = useState(() => (product?.specs ?? [{ label: '', value: '' }]).map((spec, key) => ({ ...spec, key })));
  const [categoryId, setCategoryId] = useState(product?.category.id ?? '');
  const [offer, setOffer] = useState({ condition: product?.condition ?? '', months: String(product?.warrantyMonths ?? '') });
  const [busy, setBusy] = useState('');
  const [uploads, setUploads] = useState(0);
  const onBusy = (change: 1 | -1) => setUploads((count) => count + change);
  const [error, setError] = useState('');

  const changeColors: typeof setColors = (update) => {
    setCapacities((current) => freezeStocks(current, colors));
    setColors(update);
  };
  const total = capacities.length ? capacities.reduce((sum, capacity) => sum + capacityTotal(capacity, capacities, colors), 0) : colors.reduce((sum, color) => sum + (Number(color.stock) || 0), 0);

  const done = () => { router.push('/admin/produits'); router.refresh(); };

  /** Ajoute les champs du rayon qui manquent. Les champs déjà remplis restent, les champs laissés vides ne sont pas enregistrés. */
  function fillSheet(id: string) {
    const labels = Object.values(templates[categories.find((category) => category.id === id)?.slug ?? ''] ?? {}).flat();
    const kept = specs.filter(({ value }) => value.trim());
    const known = new Set(kept.map(({ label }) => label.trim().toLowerCase().replace(/'/g, '’')));
    const next = Math.max(0, ...specs.map(({ key }) => key)) + 1;
    setSpecs([...kept, ...labels.filter((label) => !known.has(label.toLowerCase())).map((label, i) => ({ label, value: '', key: next + i }))]);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? '');
    setBusy('save');
    setError('');
    try {
      await request(product ? `/admin/products/${product.id}` : '/admin/products', {
        method: product ? 'PUT' : 'POST',
        body: {
          name: text('name'), brand: text('brand'), description: text('description'), categoryId: text('categoryId'), color: text('color') || undefined,
          // Avec des capacités, l'API reprend le prix de la moins chère.
          ...(capacities.length ? { price: Number(capacities[0].price), oldPrice: null } : { price: Number(price), oldPrice: oldPrice ? Number(oldPrice) : null }),
          capacities: capacitiesBody(capacities, colors), stock: Number(stock), colors: colorsBody(colors), ...termsBody(offer.condition, offer.months),
          featured: data.has('featured'), active: data.has('active'), images,
          specs: specs.filter(({ label, value }) => label.trim() && value.trim()).map(({ label, value }) => ({ label, value })),
        },
      });
      done();
    } catch (cause) { setError((cause as Error).message); setBusy(''); }
  }

  async function remove() {
    if (!product || !window.confirm(`Supprimer définitivement « ${product.name} » ? Pour le retirer temporairement, décochez plutôt « En ligne ».`)) return;
    setBusy('delete');
    try { await request(`/admin/products/${product.id}`, { method: 'DELETE' }); done(); } catch (cause) { setError((cause as Error).message); setBusy(''); }
  }

  return (
    <form onSubmit={submit} className="space-y-10">
      <fieldset>
        <legend className="mb-1 font-display text-xl font-semibold">Photos</legend>
        <p className="mb-4 text-muted">JPG, PNG ou WebP, 20 Mo maximum. Chaque photo est allégée et sa position GPS retirée. La première photo est l’image principale. Sans photo, une illustration est affichée. Si le produit existe en plusieurs couleurs, mettez plutôt les photos dans « Couleurs ».</p>
        <PhotoPicker images={images} onChange={setImages} onBusy={onBusy} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-display text-xl font-semibold">Informations</legend>
        <Field label="Nom" name="name" defaultValue={product?.name} required minLength={2} maxLength={140} className="sm:col-span-2" />
        <Field label="Marque" name="brand" defaultValue={product?.brand} required maxLength={60} />
        <label><span className="mb-1.5 block font-medium">Catégorie</span><select name="categoryId" value={categoryId} onChange={(event) => { setCategoryId(event.target.value); if (!product) fillSheet(event.target.value); }} required className="field"><option value="" disabled>Choisir…</option>{categories.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label className="sm:col-span-2"><span className="mb-1.5 block font-medium">Description</span><textarea name="description" defaultValue={product?.description} required rows={5} maxLength={5000} className="field" /></label>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-display text-xl font-semibold">État et garantie</legend>
        <TermsFields {...offer} onChange={(values) => setOffer({ ...offer, ...values })} required />
        <p className="text-muted sm:col-span-2">Ces informations sont affichées au client et imprimées sur son reçu. Pour un appareil d’occasion, décrivez les défauts dans la description.</p>
      </fieldset>
      {!capacities.length && (
        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-4 font-display text-xl font-semibold">Prix et stock</legend>
          <Field label="Prix (F CFA)" type="number" min={1} step={1} value={price} onChange={(event) => setPrice(event.target.value)} required />
          <Field label="Ancien prix" type="number" min={1} step={1} value={oldPrice} onChange={(event) => setOldPrice(event.target.value)} hint="À remplir pour une promotion." />
          {!colors.length && <Field label="Stock" type="number" min={0} step={1} value={stock} onChange={(event) => setStock(event.target.value)} required />}
        </fieldset>
      )}
      <ColorFields colors={colors} onChange={changeColors} onBusy={onBusy} firstStock={stock} byCapacity={capacities.length > 0} />
      <CapacityFields capacities={capacities} colors={colors} onChange={setCapacities} first={() => ({ price, oldPrice, stock })} />
      {(colors.length > 0 || capacities.length > 0) && <p className="rounded-xl bg-mist px-4 py-3">Stock total du produit : <strong className="font-medium">{total}</strong></p>}
      <fieldset>
        <legend className="mb-1 font-display text-xl font-semibold">Fiche technique</legend>
        <p className="mb-4 text-muted">Gardez les noms de champs proposés : ils servent à ranger la fiche et à comparer les produits. Un champ vide n’est pas affiché.</p>
        <div className="space-y-3">
          {specs.map((spec) => (
            <div key={spec.key} className="grid grid-cols-[1fr_1.5fr_auto] gap-2">
              {(['label', 'value'] as const).map((field) => <input key={field} className="field" value={spec[field]} maxLength={field === 'label' ? 60 : 200} aria-label={field === 'label' ? 'Caractéristique' : 'Valeur'} placeholder={field === 'label' ? 'Écran' : '6,1 pouces'} onChange={(event) => setSpecs(specs.map((other) => (other.key === spec.key ? { ...other, [field]: event.target.value } : other)))} />)}
              <button type="button" onClick={() => setSpecs(specs.filter((other) => other.key !== spec.key))} aria-label="Retirer cette ligne" className="grid size-12 place-items-center rounded-full text-muted hover:bg-mist hover:text-alert"><X className="size-5" /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" onClick={() => setSpecs([...specs, { label: '', value: '', key: Math.max(0, ...specs.map(({ key }) => key)) + 1 }])} className="btn-line"><Plus className="size-4" aria-hidden />Ajouter une ligne</button>
          {categoryId && <button type="button" onClick={() => fillSheet(categoryId)} className="btn-line">Proposer les champs du rayon</button>}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="mb-3 font-display text-xl font-semibold">Affichage</legend>
        <label className="flex min-h-10 items-center gap-3"><input type="checkbox" name="active" defaultChecked={product?.active ?? true} className="size-5 accent-green" />En ligne</label>
        <label className="flex min-h-10 items-center gap-3"><input type="checkbox" name="featured" defaultChecked={product?.featured} className="size-5 accent-green" />Produit vedette (défile dans la bannière de l’accueil)</label>
        {!colors.length && <label className="flex min-h-10 items-center gap-3"><input type="color" name="color" defaultValue={product?.color ?? '#0A5C46'} className="h-9 w-14 rounded border border-line" />Couleur de l’illustration</label>}
      </fieldset>
      <div>
        <FormError message={error} />
        <div className="mt-4 flex flex-wrap gap-3"><button type="submit" disabled={!!busy || uploads > 0} className="btn-green">{busy === 'save' ? 'Enregistrement…' : uploads ? 'Envoi des photos…' : 'Enregistrer'}</button>{product && <button type="button" onClick={remove} disabled={!!busy} className="btn-line hover:border-alert! hover:text-alert!">Supprimer</button>}</div>
      </div>
    </form>
  );
}
