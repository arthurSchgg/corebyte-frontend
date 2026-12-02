export const CATEGORIES = {
  HARDWARE: "Hardware",
  GRAPHICS_CARDS: "Graphics cards",
  PERIPHERALS: "Peripherals",
  MONITORS: "Monitors",
  GAMING: "Gaming",
  UNCATEGORIZED: "Other / unclassified",
} as const;
export type ProductCategory = keyof typeof CATEGORIES;
export type StorefrontCategory = Exclude<ProductCategory, "UNCATEGORIZED">;

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  category: ProductCategory;
}
export type ProductInput = Omit<Product, "id">;
export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}
export interface User { id: string; name: string; email: string; createdAt: string; }
export interface TokenResponse { accessToken: string; tokenType: string; expiresIn: number; }
export interface CartItem { id: string; productId: string; productName: string; imageUrl: string; unitPrice: number; quantity: number; subtotal: number; }
export interface Cart { id?: string; userId?: string; items: CartItem[]; total: number; }
export interface OrderItem { productId: string; productName: string; unitPrice: number; quantity: number; subtotal: number; }
export interface Order { id: string; status: "PLACED" | "CANCELLED"; total: number; createdAt: string; items: OrderItem[]; }
export interface ExternalOffer { title: string; merchant: string; price: number; currency: string; offerUrl: string; imageUrl?: string | null; }
export interface PriceComparison { productId: string; searchTerm: string; provider: string; fetchedAt: string; notice: string; offers: ExternalOffer[]; }
export interface CatalogFilters { page?: number; size?: number; category?: ProductCategory | ""; q?: string; sort?: string; }
