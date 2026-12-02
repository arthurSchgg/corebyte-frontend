# Corebyte Frontend

React 19 + TypeScript + Vite 7 + React Router 7 + TanStack Query 5.

The storefront keeps the Corebyte visual identity: Sora, dark navy surfaces, electric blue `#0066FF`, original SVG brand assets and hardware illustrations, and a **single pure CSS stylesheet** (`src/styles/style.css`).

## Development

Requires **Node.js 20.19+ or 22.12+** and a running Corebyte Spring Boot API / PostgreSQL.

```bash
npm install
npm run typecheck
npm run build
npm run dev
```

Open `http://localhost:5173`. To point at a different backend, create `.env` based on `.env.example` with `VITE_API_URL=http://localhost:8888`. Never put `SERPAPI_KEY`, PostgreSQL credentials or JWT signing keys into frontend variables.

```bash
npm run typecheck
npm run build
npm run preview
```

No changes to backend endpoints are necessary for this migration. The backend must permit `http://localhost:5173` in `APP_CORS_ORIGINS`.

## Architecture

- `src/pages/` — separate screens for home, catalog, product details, login, signup, cart, checkout, orders, profile and administration.
- `src/components/` — shared shell, accessible cart preview, product cards and display states.
- `src/lib/api.ts` — typed API calls and common error handling.
- `src/types/models.ts` — Java Spring Boot DTO-compatible TypeScript interfaces.
- `src/context/` — JWT session and notifications.
- `src/hooks/useCart.ts` — TanStack Query hooks and cache invalidation.
- `public/assets/` — existing Corebyte images/icons/logos.
- `src/styles/style.css` — one centralized plain stylesheet.

## Real capabilities and limitations

- Products: category navigation (`/products?category=GRAPHICS_CARDS`), case-insensitive partial name search, server-side ordering and pagination, in-stock display, stock status.
- Accounts: registration and login, profile editing, password change, logout and deactivation.
- Cart: quantity updates, removal, side drawer, total from the backend.
- Checkout: a unique `Idempotency-Key` is reused for retries; on success, order is recorded. **No payment is taken and no shipping address is collected.**
- Orders: list and inspect the user's orders.
- Admin: authenticated access to product CRUD. **Actual authorization is enforced by Spring Security.** Existing products may be `UNCATEGORIZED` until manually classified.
- External offers: authenticated on-demand Google Shopping comparison through the Spring backend. These are **third-party listings**, not Corebyte stock or prices. Verify exact models and delivery before visiting sellers; the backend must have `SERPAPI_KEY` configured for this feature.
- Stock-only toggle filters the loaded catalog page (other filters are handled server-side).

## Release preparation

1. Configure a real HTTPS backend URL for production (`VITE_API_URL=https://your-api-domain`). The frontend intentionally **does not fall back to localhost in production**.
2. Configure the deployed frontend origin in Spring Boot `APP_CORS_ORIGINS`. This must match the exact browser origin.
3. In the repository, run `npm install`, `npm run typecheck`, `npm run build`, then manually check login, product search, cart, checkout, order history and admin with a live backend.
4. Run the Vite preview server with `npm run preview` and check that direct SPA routes `/products/...`, `/login`, `/orders` work on your hosting platform.
5. Set up a real administrator account on the backend. Do not expose API secrets or database credentials as `VITE_` variables.
6. When dependency installation succeeds, commit the generated `package-lock.json` and switch CI to `npm ci` for reproducibility.

**Release limitation:** This project does not process payments, shipping or order cancellation; an order records stock and order history only. Do not present this as a real checkout/payment gateway.

## Authentication and deployment

The current backend issues short-lived bearer JWTs and does not expose refresh-cookie endpoints. To preserve login across a page refresh in the existing application, access tokens are stored in `sessionStorage`, and cleared after logout, password changes or 401 responses. This is a pragmatic migration choice, **not ideal for high-security production**: use HTTPS, CSP, XSS protections, and prefer an HTTP-only Secure/SameSite session cookie via a backend enhancement in the future. Never treat decoded JWT role claims in the UI as security enforcement.

SPA routing requires a rewrite from non-file routes to `index.html` in production; `vercel.json` provides a rewrite rule if hosting on Vercel. Static assets are served from `/assets/`.

## Git Flow

Open PRs from `refactor/*` to `develop`, then merge `develop` into `main` once approved. Avoid committing `node_modules/`, `dist/` or `.env`.

## Validation

Run `npm install`, `npm run typecheck`, `npm run build` and manually verify real API flows locally. Without a running backend and the necessary credentials, a successful frontend build does not prove login, checkout or price comparison. No automated test suite was added because the project owner previously opted against it.
