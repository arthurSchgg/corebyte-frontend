import type { Cart, CatalogFilters, Order, Page, PriceComparison, Product, ProductInput, TokenResponse, User } from "../types/models";
import { clearToken, getToken } from "./session";

const base = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "http://localhost:8888" : "")).replace(/\/$/, "");
export class ApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); this.name = "ApiError"; }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
};
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true, headers = {}, signal } = options;
  if (!base) throw new ApiError("Corebyte API is not configured. Set VITE_API_URL for this deployment.", 503);
  const token = auth ? getToken() : null;
  let response: Response;
  try { response = await fetch(`${base}${path}`, {
    method, signal,
    headers: { "Accept": "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  }); } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError("Unable to reach Corebyte API. Check the server connection and the configured URL.", 503);
  }
  if (!response.ok) {
    let message = `Request failed (HTTP ${response.status})`;
    try {
      const error = await response.json() as { detail?: string; title?: string; message?: string };
      message = error.detail || error.message || error.title || message;
    } catch { /* Empty/non-JSON error response */ }
    if (response.status === 401 && token) {
      clearToken();
      window.dispatchEvent(new Event("corebyte:session-expired"));
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return null as T;
  return response.json() as Promise<T>;
}
const encode = (id: string) => encodeURIComponent(id);
function params(input: Record<string, string | number | undefined>): string {
  const query = new URLSearchParams();
  Object.entries(input).forEach(([key, value]) => { if (value !== undefined && value !== "") query.set(key, String(value)); });
  return query.toString();
}
export const api = {
  products: (f: CatalogFilters = {}, signal?: AbortSignal) => request<Page<Product>>(`/v1/corebyte-product?${params({ page: f.page ?? 0, size: f.size ?? 12, category: f.category || undefined, q: f.q || undefined, sort: f.sort || "id,asc" })}`, { auth: false, signal }),
  product: (id: string, signal?: AbortSignal) => request<Product>(`/v1/corebyte-product/${encode(id)}`, { auth: false, signal }),
  offers: (id: string, signal?: AbortSignal) => request<PriceComparison>(`/v1/price-comparison/products/${encode(id)}`, { signal }),
  register: (body: { name: string; email: string; password: string }) => request<User>("/v1/corebyte-user", { method: "POST", body, auth: false }),
  login: (body: { email: string; password: string }) => request<TokenResponse>("/v1/auth/login", { method: "POST", body, auth: false }),
  profile: (signal?: AbortSignal) => request<User>("/v1/me", { signal }),
  updateProfile: (body: { name: string; email: string }) => request<User>("/v1/me", { method: "PUT", body }),
  updatePassword: (body: { currentPassword: string; newPassword: string }) => request<void>("/v1/me/password", { method: "PATCH", body }),
  deactivate: () => request<void>("/v1/me", { method: "DELETE" }),
  cart: (signal?: AbortSignal) => request<Cart>("/v1/me/cart", { signal }).catch((error: unknown) => { if (error instanceof ApiError && error.status === 404) return { items: [], total: 0 } as Cart; throw error; }),
  addToCart: (productId: string, quantity: number) => request<Cart>("/v1/me/cart/items", { method: "POST", body: { productId, quantity } }),
  updateCartItem: (itemId: string, quantity: number) => request<Cart>(`/v1/me/cart/items/${encode(itemId)}`, { method: "PUT", body: { quantity } }),
  removeCartItem: (itemId: string) => request<void>(`/v1/me/cart/items/${encode(itemId)}`, { method: "DELETE" }),
  checkout: (requestId: string) => request<Order>("/v1/orders/checkout", { method: "POST", headers: { "Idempotency-Key": requestId } }),
  orders: (signal?: AbortSignal) => request<Order[]>("/v1/orders/me", { signal }),
  saveProduct: (body: ProductInput, id?: string) => request<Product>(id ? `/v1/corebyte-product/${encode(id)}` : "/v1/corebyte-product", { method: id ? "PUT" : "POST", body }),
  deleteProduct: (id: string) => request<void>(`/v1/corebyte-product/${encode(id)}`, { method: "DELETE" }),
};
