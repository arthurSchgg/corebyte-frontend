// Change the address here if Spring Boot is running elsewhere.
const API_BASE = "http://localhost:8888";
const TOKEN_KEY = "corebyte.accessToken";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request(path, options = {}) {
  const { method = "GET", data, headers = {}, auth = true } = options;
  const token = auth ? sessionStorage.getItem(TOKEN_KEY) : null;
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      ...(data !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {})
  });

  if (!response.ok) {
    const problem = await response.json().catch(() => null);
    if (response.status === 401 && token) {
      sessionStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new CustomEvent("corebyte:session-expired"));
    }
    const message = problem?.detail || problem?.title || `Request failed (HTTP ${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return response.status === 204 ? null : response.json();
}

const qs = (params) => new URLSearchParams(params).toString();

export const api = {
  // Backend applies category, name and ordering before pagination.
  products: (page = 0, size = 12, filters = {}) => {
    const params = { page, size };
    if (filters.category) params.category = filters.category;
    if (filters.q) params.q = filters.q;
    if (filters.sort) params.sort = filters.sort;
    return request(`/v1/corebyte-product?${qs(params)}`, { auth: false });
  },
  product: (id) => request(`/v1/corebyte-product/${encodeURIComponent(id)}`, { auth: false }),
  // Separate read-only prices from external retailers; the backend holds the SerpApi key.
  externalOffers: (productId) => request(`/v1/price-comparison/products/${encodeURIComponent(productId)}`),
  productByName: (name) => request(`/v1/corebyte-product/search?${qs({ name })}`, { auth: false }),
  register: (data) => request("/v1/corebyte-user", { method: "POST", data, auth: false }),
  login: (data) => request("/v1/auth/login", { method: "POST", data, auth: false }),
  profile: () => request("/v1/me"),
  updateProfile: (data) => request("/v1/me", { method: "PUT", data }),
  changePassword: (data) => request("/v1/me/password", { method: "PATCH", data }),
  deactivate: () => request("/v1/me", { method: "DELETE" }),
  cart: () => request("/v1/me/cart"),
  addToCart: (productId, quantity = 1) => request("/v1/me/cart/items", { method: "POST", data: { productId, quantity } }),
  changeQuantity: (itemId, quantity) => request(`/v1/me/cart/items/${encodeURIComponent(itemId)}`, { method: "PUT", data: { quantity } }),
  removeFromCart: (itemId) => request(`/v1/me/cart/items/${encodeURIComponent(itemId)}`, { method: "DELETE" }),
  checkout: (key) => request("/v1/orders/checkout", { method: "POST", headers: { "Idempotency-Key": key } }),
  orders: () => request("/v1/orders/me"),
  saveProduct: (data, id) => request(id ? `/v1/corebyte-product/${encodeURIComponent(id)}` : "/v1/corebyte-product", { method: id ? "PUT" : "POST", data }),
  deleteProduct: (id) => request(`/v1/corebyte-product/${encodeURIComponent(id)}`, { method: "DELETE" })
};
