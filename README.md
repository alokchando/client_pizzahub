# PizzaHub — Client

Full-stack pizza marketplace and multi-vendor ordering platform built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, **shadcn/ui**, **Recharts**, **Better Auth**, **ImgBB**, and **Stripe Checkout**.

---

## Links

- **Live Site:** `[<LIVE_SITE_URL>](https://pizzahubclient-five.vercel.app/)`
- **Client Repository:** `[<CLIENT_GITHUB_REPO_URL>](https://github.com/alokchando/client_pizzahub)`
- **Server Repository:** `[<SERVER_GITHUB_REPO_URL>](https://github.com/alokchando/server_pizzahub)`

---

## Key Features by Role

### Public Visitors
- Responsive PizzaHub home page with animated hero banner, clickable pizza category cards, featured menu grid, **Why Choose PizzaHub**, and **How It Works** sections.
- Public `/menu` catalogue with search, category filter (`?category=<slug>`), location filter, and price sorting (`price_asc` / `price_desc`).
- Email/password sign-in & sign-up (Customer or Vendor self-registration; Admin is never self-assigned) plus Google OAuth via Better Auth.
- Branded custom 404 page.

### Customer (`/dashboard/customer`)
- **Overview (`/dashboard/customer`)**: Order statistics cards and status breakdown chart (Recharts).
- **Menu Details & Ordering (`/menu/[id]`)**: Private item detail view with delivery date, address, and message order submission.
- **My Orders (`/dashboard/customer/orders`)**: Full order history with status badges and cancellation for pending orders.

### Vendor (`/dashboard/vendor`)
- **Overview (`/dashboard/vendor`)**: Menu statistics, active subscription plan badge (`Free` / `Premium`), and order status chart (Recharts).
- **Add Menu Item (`/dashboard/vendor/add-item`)**: Validated form (name, 6 categories, description, price, location, required ImgBB image upload with live progress bar) submitting to `POST /api/vendor/menu`, with clear **Free plan 3-item limit** handling and Upgrade link.
- **My Items (`/dashboard/vendor/my-items`)**: Responsive table/card view with status badges (`pending`, `approved`, `rejected`, `inactive`), status filter tabs, search, **Update** modal (optional ImgBB replacement), and **Delete** confirmation modal.
- **Incoming Orders (`/dashboard/vendor/orders`)**: Order cards with customer info, item details, delivery date, address, message, and status badges. **Accept** and **Reject** buttons appear only for pending orders (`PATCH /api/orders/:id/status`).
- **Subscription & Plans (`/dashboard/vendor/subscription`)**: Free (max 3 active items) vs Premium (unlimited active items, Premium badge, featured menu placement) comparison with active/total usage indicator and **Upgrade to Premium** button launching Stripe Checkout (`POST /api/payments/create-checkout-session`).
- **Stripe Return Pages (`/payment/success`, `/payment/cancel`)**: Protected vendor pages. `/payment/success` performs a read-only `GET /api/auth/me` check (never activates Premium on the client redirect) and supports manual status refresh while Stripe webhooks finish processing.

### Admin (`/dashboard/admin`)
- **Overview (`/dashboard/admin`)**: Platform stat cards (Total Users, Vendors, Customers, Menu Items, Pending Menu Items, Total Transactions), responsive Recharts overview chart, and quick action links.
- **Manage Users (`/dashboard/admin/users`)**: Search by name/email, filter by role (`customer`, `vendor`, `admin`), view user/vendor details, and toggle **Block / Unblock** (`PATCH /api/admin/users/:id/block`) with loading states and Sonner feedback (self-blocking disabled).
- **Manage Menu Items (`/dashboard/admin/menu`)**: Search and filter by status (`pending`, `approved`, `rejected`, `inactive`) and category. Moderate items with **Approve**, **Reject**, **Deactivate** (`PATCH /api/admin/menu/:id/status`), or **Delete** (`DELETE /api/admin/menu/:id`) with confirmation modal.
- **Transactions (`/dashboard/admin/transactions`)**: Strictly **read-only** ledger of vendor subscription payments (vendor info, plan, amount, currency, payment status, date). No edit or delete actions.

### Shared Profile Settings (`/dashboard/profile`)
- Accessible to all authenticated users (Customer, Vendor, Admin).
- Edit display **name**, optional **profile photo** (ImgBB upload with live progress bar), and **businessName** (vendors only) via `PATCH /api/profile`.
- `role`, `isBlocked`, and `subscriptionPlan` (plus `subscriptionExpiresAt`) are strictly read-only.

---

## Tech Stack & Packages

| Category | Packages |
| --- | --- |
| Framework & Runtime | `next` (16.5.3, App Router, Turbopack), `react` (19.3.1), `react-dom` (19.3.1), `typescript` |
| Styling & UI | `tailwindcss` (v4), `@tailwindcss/turbopack`, `tw-animate-css`, `shadcn`, `radix-ui`, `class-variance-authority`, `cn` |
| Auth & API | `better-auth` (`better-auth/react` with `jwtClient` & `inferAdditionalFields`) |
| Charts, Motion & Icons | `recharts`, `framer-motion`, `lucide-react` |
| Notifications | `sonner` (global `<Toaster />`, zero browser `alert()` calls) |
| Linting | `eslint`, `eslint-config-next` |

---

## Application Routes

| Route | Access | Purpose |
| --- | --- | --- |
| `/` | Public | Landing page with hero, categories, featured menu |
| `/menu` | Public | Searchable, filterable, sortable public menu |
| `/menu/[id]` | Authenticated | Item detail view and order placement |
| `/sign-in`, `/sign-up` | Public | Email/password & Google OAuth authentication |
| `/dashboard/customer` | Customer | Customer overview & order stats |
| `/dashboard/customer/orders` | Customer | Order history & pending cancellation |
| `/dashboard/vendor` | Vendor | Vendor overview & order status chart |
| `/dashboard/vendor/add-item` | Vendor | Add new menu item with ImgBB upload |
| `/dashboard/vendor/my-items` | Vendor | Manage vendor's own menu items |
| `/dashboard/vendor/orders` | Vendor | Accept/reject incoming pending orders |
| `/dashboard/vendor/subscription` | Vendor | Free vs Premium plans & Stripe Checkout |
| `/payment/success` | Vendor | Read-only Stripe checkout confirmation check |
| `/payment/cancel` | Vendor | Checkout cancellation confirmation |
| `/dashboard/admin` | Admin | Platform stats & Recharts overview |
| `/dashboard/admin/users` | Admin | Search, filter & block/unblock users |
| `/dashboard/admin/menu` | Admin | Moderate & delete vendor menu items |
| `/dashboard/admin/transactions` | Admin | Read-only vendor subscription ledger |
| `/dashboard/profile` | Authenticated | Update name, photo & vendor business name |

---

## Environment Variables

> Never commit real secrets. Set frontend variables in `client/.env.local` and backend variables in `server/.env`.

### Frontend (`client/.env.local`)
| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the Express + Better Auth backend (default: `http://localhost:3001`) |
| `NEXT_PUBLIC_IMGBB_API_KEY` | ImgBB API key used for browser-to-ImgBB image uploads (sign-up, add/edit item, profile photo) |

### Backend (`server/.env` — Reference Names Only)
| Variable | Description |
| --- | --- |
| `PORT` | Express server port (e.g. `3001`) |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS with `credentials: true` (e.g. `http://localhost:3000`) |
| `MONGODB_URI` | MongoDB connection string (`user`, `menuItems`, `orders`, `transactions`) |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth for session/token signing |
| `BETTER_AUTH_URL` | Public base URL of the backend auth server |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `STRIPE_SECRET_KEY` | Stripe secret key for creating Checkout Sessions |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`stripe-signature` verification) |
| `STRIPE_PRICE_ID` | Stripe Price ID for the Vendor Premium subscription |

---

## Local Setup

```bash
# 1. Install dependencies
cd client
npm install

# 2. Configure environment variables
cp .env.example .env.local
# Fill in NEXT_PUBLIC_API_URL and NEXT_PUBLIC_IMGBB_API_KEY

# 3. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (make sure the Express backend is running with `CLIENT_ORIGIN=http://localhost:3000`).

### Verification Commands
```bash
npm run lint
npm run build
npx tsc --noEmit
```

---

## Challenge Requirements Notes

### Search, Filter & Price-Sort API Query Params
- The public menu catalogue (`/menu`) supports URL-synced category pre-filtering (`?category=<slug>`) for the six categories (`classic`, `vegetarian`, `meat-lovers`, `specialty`, `sides`, `beverages`).
- `GET /api/menu` supports query parameters such as `featured=true` (used by the Home page featured section), plus search/category/location/sort query patterns (`search`, `category`, `location`, `sort` with `price_asc` / `price_desc`).
- Admin and vendor dashboards apply responsive status, role, category, and search filtering cleanly on top of normalized API responses.

### Express JWT, Session & Role Middleware Flow
- Better Auth is mounted at `/api/auth/*` and exposes `GET /api/auth/me` (returning `role`, `isBlocked`, `subscriptionPlan`, and `subscriptionExpiresAt`) and `GET /api/auth/token` (JWT plugin).
- The frontend API client (`src/lib/api.ts`) always sends `credentials: "include"`, caches and attaches `Authorization: Bearer <token>` on protected requests (never on `/api/auth/*`), and refreshes the JWT once on `401`.
- Backend middleware enforces security in order:
  1. `verifyToken` — validates the session/JWT (`401` if missing or invalid).
  2. `checkNotBlocked` — blocks suspended accounts (`403` when `isBlocked: true`).
  3. `requireRole("vendor" | "customer" | "admin")` — enforces role-based access (`403` on mismatch).
- `POST /api/payments/create-checkout-session` only creates a Stripe Checkout Session with `vendorId` in metadata and returns `{ url }`. Subscription activation happens strictly server-side inside `POST /api/payments/webhook` (`stripe-signature` + raw body verification) on `checkout.session.completed` (and expiration/cancellation on `customer.subscription.deleted`).
- On the client, `ProtectedRoute` waits during session loading before deciding to redirect, so reloading any private route while logged in never falsely bounces the user to `/sign-in`.

---

## Theme Palette

Defined in `src/app/globals.css`:
- **Pizza Red:** `#D32F2F` (`--pizza-red`, primary buttons & active states)
- **Pizza Orange:** `#F57C00` (`--pizza-orange`, accents & focus rings)
- **Pizza Cream:** `#FFF8F0` (`--pizza-cream`, warm page background)
- **Charcoal:** `#1F2937` (`--pizza-charcoal`, primary text)
- **Supporting:** Cheese `#FFC857`, Basil `#2F855A`, Crust `#8B5A2B`
