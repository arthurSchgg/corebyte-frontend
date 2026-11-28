# Corebyte frontend

HTML, one CSS file (`css/style.css`) and three JavaScript modules (`js/app.js`, `js/api.js`, `js/auth.js`). No framework, build step or library is required.

## Run locally

1. Start the Corebyte Spring Boot backend on `http://localhost:8888` and make sure PostgreSQL/Flyway have been configured.
2. Open this folder with VS Code **Live Server**, or run `python -m http.server 5500` from the repository root and visit `http://localhost:5500`.
3. If the API uses another address, change `API_BASE` at the beginning of `js/api.js`.
4. The backend must permit the frontend origin (`http://127.0.0.1:5500`, `http://localhost:5500` or the Live Server port) via Spring Security CORS. A browser blocks cross-origin requests otherwise. Do not use `Access-Control-Allow-Origin: *` for credentials.

## Supported pages

- `index.html` — home with live featured products and existing Corebyte assets.
- `pages/products.html` — paginated live product catalog, current-page sort and stock filter, **exact-name** server search.
- `pages/product.html?id=<UUID>` — product details and add to cart.
- `pages/login.html`, `register.html` — authentication and sign-up.
- `pages/cart.html`, `checkout.html` — cart changes and idempotent order creation.
- `pages/orders.html`, `profile.html` — order history and self-service profile.
- `pages/admin.html` — product administration for ADMIN JWTs; the API enforces permissions.

## Backend contracts and limits

- The API returns Spring Page objects with a `content` array for product listings.
- Product search by name is currently **exact-match**, not autocomplete or substring search. Stock filtering and sorting are scoped to the **current loaded page**. Brand/category filters need backend support.
- Cart and order endpoints derive the user identity from the JWT.
- Checkout requires a unique UUID in the `Idempotency-Key` header; retries for the same logical checkout reuse the same UUID. Checkout records orders and deducts stock **without payment processing or delivery details**.
- The backend must have an administrator account provisioned securely before the admin page is useful.

## Token handling

Access tokens are held in `sessionStorage` (cleared when the tab closes). This is a simple multi-page solution, not a substitute for production-grade session design. Tokens last about 15 minutes; there is no refresh-token endpoint. The server verifies every protected request and rejects inactive users and expired tokens. Use HTTPS and a careful XSS/content-security strategy in production.

## Development notes

Update styles in the one stylesheet and page behaviors in `js/app.js`. API fetches stay in `js/api.js`; token management stays in `js/auth.js`. API strings are inserted via `textContent`, not interpolated into `innerHTML`.

The local product illustrations are examples only. Product imagery and prices in the catalog come from your database; an icon is shown only if the product image URL is unusable.

## Integrated storefront
The cart icon opens an accessible cart preview. All protected operations still require a valid JWT from the backend. Product filters are limited to the data supported by the current API.

## Manual review
Open the site via a local HTTP server. Visit all pages at desktop and mobile sizes, sign in, view live products, manage the cart and check an idempotent checkout. Check the browser console and Network panel. Do not use real payment data; no payment gateway has been implemented.
