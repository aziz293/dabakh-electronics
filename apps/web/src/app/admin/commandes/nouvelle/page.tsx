import type { Metadata } from 'next';
import { connection } from 'next/server';
import { SaleForm } from '@/components/admin/sale-form';
import { adminApi } from '@/lib/admin';
import type { Product } from '@/lib/types';

export const metadata: Metadata = { title: 'Vente hors site' };

export default async function NewSalePage() {
  await connection();
  const products = (await adminApi<Product[]>('/products')) ?? [];
  return (
    <>
      <h1 className="text-3xl sm:text-4xl">Vente hors site</h1>
      <p className="mt-2 mb-8 max-w-2xl text-muted">Pour un client qui a acheté en boutique, par téléphone ou sur WhatsApp. La vente est enregistrée et son reçu est prêt aussitôt.</p>
      <SaleForm products={products.map(({ id, name, price, stock, condition, warrantyMonths }) => ({ id, name, price, stock, condition, warrantyMonths }))} today={new Date().toISOString().slice(0, 10)} />
    </>
  );
}
