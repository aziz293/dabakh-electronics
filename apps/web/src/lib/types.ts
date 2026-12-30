export interface Category { id: string; slug: string; name: string; illustration: string; count: number }
export type Condition = 'new' | 'refurbished' | 'used';
/** État et garantie en mois. Vide : non précisé ; 0 mois : sans garantie. */
export interface Terms { condition: Condition | null; warrantyMonths: number | null }
export interface ProductColor { id: string; name: string; hex: string; stock: number; images: string[] }
/** stocks : unités par couleur (identifiant → nombre), vide sans couleurs. */
export interface ProductCapacity { id: string; name: string; price: number; oldPrice: number | null; stock: number; stocks: Record<string, number> }
export interface Product extends Terms {
  id: string; slug: string; name: string; brand: string; description: string;
  price: number; oldPrice: number | null; stock: number;
  specs: { label: string; value: string }[]; images: string[]; colors: ProductColor[]; capacities: ProductCapacity[];
  illustration: string; color: string; featured: boolean; active: boolean;
  category: Omit<Category, 'count'>;
}
/** Réponse de /products/:slug, avec la fiche technique rangée par rubrique. */
export interface ProductSheet { product: Product; sheet: { title: string; specs: Product['specs'] }[]; related: Product[] }
export type SpecTemplates = Record<string, Record<string, string[]>>;
export interface ProductPage { items: Product[]; total: number; page: number; pages: number; brands: { name: string; count: number }[]; conditions: { name: Condition; count: number }[] }
export interface Zone { id: string; name: string; fee: number; delay: string }
export interface User { id: string; name: string; email: string; phone: string | null; role: 'client' | 'admin' }
export type OrderStatus = 'pending' | 'sold' | 'cancelled';
export interface Order {
  id: string; number: string; customerName: string; phone: string | null; note: string | null;
  status: OrderStatus; total: number; createdAt: string; soldAt: string | null; inStore: boolean;
  items: ({ id: string; name: string; unitPrice: number; quantity: number } & Terms)[];
}
export interface PostCard {
  id: string; slug: string; title: string; summary: string; image: string | null; illustration: string;
  categorySlug: string | null; publishedAt: string | null; updatedAt: string;
}
export interface Post extends PostCard { body: string }
