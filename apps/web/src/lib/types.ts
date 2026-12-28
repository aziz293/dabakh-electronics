export interface Category { id: string; slug: string; name: string; illustration: string; count: number }
export interface Product {
  id: string; slug: string; name: string; brand: string; description: string;
  price: number; oldPrice: number | null; stock: number;
  specs: { label: string; value: string }[]; images: string[];
  illustration: string; color: string; featured: boolean; active: boolean;
  category: Omit<Category, 'count'>;
}
/** best : vrai si le produit a réellement été vendu récemment. */
export interface BestProduct extends Product { best: boolean }
export interface ProductPage { items: Product[]; total: number; page: number; pages: number; brands: { name: string; count: number }[] }
export interface Zone { id: string; name: string; fee: number; delay: string; pickup: boolean }
export interface User { id: string; name: string; email: string; phone: string | null; role: 'client' | 'admin' }
export type OrderStatus = 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'on_site' | 'wave' | 'orange_money';
export interface Order {
  id: string; number: string; customerName: string; phone: string; pickup: boolean; paidAt: string | null; zoneName: string; address: string; note: string | null;
  paymentMethod: PaymentMethod; status: OrderStatus; subtotal: number; deliveryFee: number; total: number; createdAt: string;
  items: { id: string; name: string; unitPrice: number; quantity: number }[];
}
export interface AdminOrder extends Order { next: OrderStatus[] }
