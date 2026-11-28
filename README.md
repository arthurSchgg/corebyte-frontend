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

## Branch and review

The frontend consists of the existing Corebyte visual assets, HTML pages, a single CSS file and only three JS files. The cart preview opens from the header; all protected operations still require a valid JWT issued by Spring Boot.

### Manual acceptance list (without introducing test suites)

- Visit all 10 pages at both desktop and mobile widths.
- Start the API, create an account and log in; confirm product list, details and cart.
- Submit checkout once; retry with the same idempotency key only after an uncertain network result.
- Check account updates and order history; open Admin with an authorized account.
- Browser console and Network tab should have no failing requests when the API is available.

## Product categories
- Home category cards now open `/pages/products.html?category=GRAPHICS_CARDS` (or another explicit category).
- The backend `GET /v1/corebyte-product` supports optional `category`, partial `q`, `page`, `size` and `sort` parameters.
- The admin form now includes a required category for product creation and updates.
- Flyway V3 labels old products `UNCATEGORIZED`; administrators must assign their proper category, not guess by product name.
- Stock-only remains scoped to the loaded page; category, search and sorting happen in the backend.

## External prices (optional, not Corebyte checkout prices)

Product detail pages include a **Find live offers** button. It calls the authenticated backend endpoint
`GET /v1/price-comparison/products/{productId}`; the Spring Boot server (not the public JS)
uses `SERPAPI_KEY` to search Google Shopping in Brazil. The backend caches results for 20 minutes.
Without a configured key, the UI displays a clear unavailable message and continues to work.
External offers are **third-party search results**, sometimes different models or SKUs, and
shipping or stock may differ. These offers NEVER overwrite the Corebyte product's stored price,
cart totals or checkout. API usage may be billed by the provider; no real-time results are shown
unless the upstream API actually responds.
