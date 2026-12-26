# PizzaHub — Frontend

Next.js (App Router) storefront for PizzaHub, styled with a warm pizza-themed palette.

## Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Turbopack)
- **Styling:** Tailwind CSS v4 + `tw-animate-css`
- **UI components:** shadcn/ui (Radix primitives, `radix-nova` style)
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Toasts:** Sonner (mounted globally in `src/app/layout.tsx`)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm run lint    # eslint
```

## Project layout

```
src/
  app/
    globals.css          # Tailwind v4 theme, brand palette, shadcn tokens, Sonner styles
    layout.tsx           # Root layout: Plus Jakarta Sans, AuthProvider, Navbar, Footer, <Toaster />
    not-found.tsx        # Custom 404 page (rendered inside the root layout)
    page.tsx             # Starter landing page using every integration
  components/
    layout/
      navbar.tsx         # Responsive navbar: public links, role-aware links, profile dropdown
      footer.tsx         # Footer: brand, quick links, contact info, socials, copyright
    providers/
      auth-provider.tsx  # Session context backed by GET /api/auth/me + POST /api/auth/sign-out
    icons/social-icons.tsx  # X (new logo), Instagram, Facebook, YouTube SVGs
    logo.tsx             # Shared PizzaHub logo
    ui/                  # shadcn/ui components (button, card, avatar, dropdown-menu, sheet, loading-spinner)
  lib/
    api.ts               # Fetch helper: API_BASE_URL, JWT attachment/refresh, ApiError, api.{get,post,put,patch,delete}
    auth-client.ts       # Better Auth browser client (email/password + Google OAuth)
    navigation.ts        # Route map, public links, role-aware links, active-link helper
    utils.ts             # cn() helper
  types/auth.ts          # AuthUser, UserRole, role normalization + initials helpers
```

Add more shadcn/ui components with:

```bash
npx shadcn@latest add <component>
```

## Theme

Brand tokens live in `src/app/globals.css` and are exposed as Tailwind utilities and shadcn/ui semantic colors.

| Token | Value | Usage |
| --- | --- | --- |
| `--pizza-red` | `#D32F2F` | Primary brand color (`bg-pizza-red`, `bg-primary`) |
| `--pizza-orange` | `#F57C00` | Accent / focus ring (`text-pizza-orange`, `bg-ring`) |
| `--pizza-cream` | `#FFF8F0` | Page background (`bg-pizza-cream`, `bg-background`) |
| `--pizza-charcoal` | `#1F2937` | Body text (`text-pizza-charcoal`, `text-foreground`) |

Supporting shades: cheese `#FFC857`, basil `#2F855A`, crust `#8B5A2B`, plus a warm `.dark` variant.

Fonts: **Plus Jakarta Sans** is loaded in `layout.tsx` and drives both body text and headings (`font-heading` is applied to all `h1`–`h6` in `globals.css`).

## Navigation & auth state

`Navbar` and `Footer` are rendered globally from `src/app/layout.tsx`. The backend URL defaults to `http://localhost:3001` and can be overridden with `NEXT_PUBLIC_API_URL` (see `.env.example`).

- Guests see **Home**, **Browse Menu**, **Sign In**, and **Sign Up**.
- Signed-in users get role-aware links (`customer`, `vendor`, `admin`) plus a profile dropdown with avatar, name, email, role badge, **Dashboard**, **Profile Settings**, and **Logout**.
- `AuthProvider` loads the session from `GET /api/auth/me` (with credentials) and signs out via `POST /api/auth/sign-out`. For the backend to accept requests from the Next.js dev server, set `CLIENT_ORIGIN=http://localhost:3000` in `server/.env`.
- Route paths are centralized in `src/lib/navigation.ts` and should match the pages as they are added:

| Page | Route |
| --- | --- |
| Home / Browse Menu | `/` / `/menu` |
| Sign In / Sign Up | `/sign-in` / `/sign-up` |
| Customer | `/dashboard`, `/orders` |
| Vendor | `/vendor/dashboard`, `/vendor/menu`, `/vendor/orders` |
| Admin | `/admin/dashboard`, `/admin/users`, `/admin/menu`, `/admin/transactions` |
| Profile Settings | `/settings/profile` |

## API & auth clients

### `src/lib/api.ts`

A small typed `fetch` wrapper for the Express backend. `API_BASE_URL` comes from `NEXT_PUBLIC_API_URL` and defaults to `http://localhost:3001`.

```ts
import { api, ApiError } from "@/lib/api";

const items = await api.get<MenuItem[]>("/api/menu", {
  query: { category: "pizza", page: 1 },
});
const order = await api.post<{ order: Order }>("/api/orders", payload);
```

- Sends cookies on every request (`credentials: "include"`, `cache: "no-store"`).
- Fetches a Better Auth JWT from `GET /api/auth/token`, caches it until shortly before `exp`, and attaches `Authorization: Bearer <token>` automatically. Concurrent callers share one token request.
- On `401` it clears the cached token, refreshes once, and replays the request (disable with `skipAuthRefresh: true`).
- Never attaches the JWT to `/api/auth/*` endpoints (those use the session cookie); pass `auth: false` to opt out per request.
- JSON-encodes plain objects/arrays; `FormData`, `Blob`, `URLSearchParams`, strings and streams pass through untouched.
- Non-2xx responses throw `ApiError` with `status`, `data`, `url`, and `isUnauthorized` / `isForbidden` / `isNotFound` helpers.
- Use `clearAuthToken()` after signing out to drop the cached JWT.

### `src/lib/auth-client.ts`

Better Auth browser client (`better-auth/react`) pointing at the same backend and base path `/api/auth`, with the `jwtClient()` plugin and `credentials: "include"`.

```ts
import {
  authClient,
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  signOutUser,
  useSession,
} from "@/lib/auth-client";

await signInWithEmail({ email, password });
await signUpWithEmail({ name, email, password, role: "customer" });
await signInWithGoogle("/dashboard"); // redirects to Google, then back to callbackURL
const { data, isPending } = useSession();
await signOutUser(); // also clears the cached JWT
```

## UI helpers

- **`LoadingSpinner`** (`src/components/ui/loading-spinner.tsx`): brand-red spinner with `size` (`xs`–`xl`), `label`, `showLabel`, `fullPage`, and `className` props. It renders `role="status"` with an accessible label.

  ```tsx
  <LoadingSpinner />
  <LoadingSpinner size="sm" showLabel label="Saving…" />
  <LoadingSpinner fullPage label="Loading your menu…" />
  ```

- **404 page** (`src/app/not-found.tsx`): custom PizzaHub-styled "lost slice" page shown for unmatched routes and `notFound()` calls, rendered inside the global Navbar/Footer. Links back to Home and Browse Menu, plus a helpful-links card.
