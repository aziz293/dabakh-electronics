'use client';

import { Bold, Heading2, ImagePlus, Link2, List, X } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { request } from '@/lib/client';
import type { Category, Post } from '@/lib/types';
import { ArticleBody } from '../article-body';
import { Field, FormError } from '../field';

const TOOLS = [
  { name: 'Sous-titre', icon: Heading2, before: '\n## ', after: '\n', sample: 'Sous-titre' },
  { name: 'Gras', icon: Bold, before: '**', after: '**', sample: 'texte important' },
  { name: 'Liste', icon: List, before: '\n- ', after: '\n', sample: 'Élément' },
  { name: 'Lien', icon: Link2, before: '[', after: '](/boutique)', sample: 'texte du lien' },
];

export function PostForm({ post, categories }: { post?: Post; categories: Category[] }) {
  const router = useRouter();
  const editor = useRef<HTMLTextAreaElement>(null);
  const [body, setBody] = useState(post?.body ?? '');
  const [image, setImage] = useState(post?.image ?? null);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const online = !!post?.publishedAt;

  const done = () => { router.push('/admin/guides'); router.refresh(); };

  function insert({ before, after, sample }: (typeof TOOLS)[number]) {
    const area = editor.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end } = area;
    const chosen = body.slice(start, end) || sample;
    setBody(body.slice(0, start) + before + chosen + after + body.slice(end));
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(start + before.length, start + before.length + chosen.length); });
  }

  async function upload(file?: File) {
    if (!file) return;
    setBusy('photo');
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      setImage((await request<{ url: string }>('/admin/uploads', { method: 'POST', body: form })).url);
    } catch (cause) { setError((cause as Error).message); }
    setBusy('');
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    // Le bouton utilisé décide de l'état : publié ou brouillon.
    const published = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish';
    if (online && !published && !window.confirm('Retirer ce guide du site ? Il redevient un brouillon.')) return;
    setBusy('save');
    setError('');
    try {
      await request(post ? `/admin/posts/${post.id}` : '/admin/posts', {
        method: post ? 'PUT' : 'POST',
        body: { title: data.get('title'), summary: data.get('summary'), body, image, categorySlug: data.get('categorySlug') || null, published },
      });
      done();
    } catch (cause) { setError((cause as Error).message); setBusy(''); }
  }

  async function remove() {
    if (!post || !window.confirm(`Supprimer définitivement « ${post.title} » ?`)) return;
    setBusy('delete');
    try { await request(`/admin/posts/${post.id}`, { method: 'DELETE' }); done(); } catch (cause) { setError((cause as Error).message); setBusy(''); }
  }

  const tab = 'min-h-10 rounded-full px-4 aria-pressed:bg-green aria-pressed:text-white';
  return (
    <form onSubmit={submit} className="space-y-6">
      <Field label="Titre" name="title" defaultValue={post?.title} required minLength={5} maxLength={120} />
      <Field label="Résumé" name="summary" defaultValue={post?.summary} required minLength={10} maxLength={220} hint="Affiché sous le titre, dans Google et dans les liens partagés." />
      <label className="block"><span className="mb-1.5 block font-medium">Produits proposés à la fin</span><select name="categorySlug" defaultValue={post?.categorySlug ?? ''} className="field"><option value="">Aucun</option>{categories.map(({ id, slug, name }) => <option key={id} value={slug}>{name}</option>)}</select></label>
      <div>
        <p className="mb-1.5 font-medium">Photo (facultatif)</p>
        {image ? (
          <div className="relative w-60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Photo du guide" className="aspect-[3/2] w-full rounded-xl border border-line object-cover" />
            <button type="button" onClick={() => setImage(null)} aria-label="Retirer la photo" className="absolute -top-2 -right-2 grid size-9 place-items-center rounded-full bg-forest text-white hover:bg-alert"><X className="size-4" /></button>
          </div>
        ) : (
          <label className="btn-line has-focus-visible:border-green"><ImagePlus className="size-5" aria-hidden />{busy === 'photo' ? 'Envoi…' : 'Ajouter une photo'}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={!!busy} onChange={(event) => { upload(event.target.files?.[0]); event.target.value = ''; }} /></label>
        )}
      </div>
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-full bg-mist p-1"><button type="button" aria-pressed={!preview} onClick={() => setPreview(false)} className={tab}>Texte</button><button type="button" aria-pressed={preview} onClick={() => setPreview(true)} className={tab}>Aperçu</button></div>
          {!preview && <div className="flex gap-1">{TOOLS.map((tool) => <button key={tool.name} type="button" title={tool.name} aria-label={tool.name} onClick={() => insert(tool)} className="grid size-11 place-items-center rounded-full hover:bg-mist hover:text-green"><tool.icon className="size-5" aria-hidden /></button>)}</div>}
        </div>
        {preview ? (
          <div className="min-h-60 rounded-xl border border-line p-5 sm:p-8"><ArticleBody>{body || 'Rien à afficher pour le moment.'}</ArticleBody></div>
        ) : (
          <textarea ref={editor} value={body} onChange={(event) => setBody(event.target.value)} aria-label="Texte du guide" rows={24} maxLength={30000} className="field leading-relaxed" />
        )}
      </div>
      <div>
        <FormError message={error} />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" value="publish" disabled={!!busy} className="btn-green">{online ? 'Enregistrer' : 'Publier'}</button>
          <button type="submit" value="draft" disabled={!!busy} className="btn-line">{online ? 'Repasser en brouillon' : 'Enregistrer le brouillon'}</button>
          {online && <Link href={`/guides/${post.slug}`} target="_blank" className="btn-line">Voir sur le site</Link>}
          {post && <button type="button" onClick={remove} disabled={!!busy} className="btn-line hover:border-alert! hover:text-alert!">Supprimer</button>}
        </div>
      </div>
    </form>
  );
}
