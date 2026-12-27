import { ProductTable } from '@/components/admin/product-table';
import { adminApi } from '@/lib/admin';
import type { Product } from '@/lib/types';

export default async function ProductsPage() {
  return <ProductTable products={(await adminApi<Product[]>('/products')) ?? []} />;
}
