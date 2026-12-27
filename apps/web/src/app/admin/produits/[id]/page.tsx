import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/product-form';
import { adminApi } from '@/lib/admin';
import { getCategories } from '@/lib/server';
import type { Product } from '@/lib/types';

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [categories, product] = await Promise.all([getCategories(), id === 'nouveau' ? undefined : adminApi<Product>(`/products/${encodeURIComponent(id)}`)]);
  if (product === null) notFound();
  return (
    <div className="max-w-3xl">
      <Link href="/admin/produits" className="link">Tous les produits</Link>
      <h1 className="mt-3 mb-8 text-3xl sm:text-4xl">{product?.name ?? 'Nouveau produit'}</h1>
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
