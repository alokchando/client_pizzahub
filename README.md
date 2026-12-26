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
cp .env.example .env.local   # then fill in the values below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | No (defaults to `http://localhost:3001`) | Express + Better Auth backend base URL |
| `NEXT_PUBLIC_IMGBB_API_KEY` | Only for profile photo uploads | Free ImgBB API key from [api.imgbb.com](https://api.imgbb.com), used by `/sign-up` to host the optional profile image. Inlined into the browser bundle at dev/build time, so restart the dev server after changing it. |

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
    sign-up/page.tsx     # /sign-up page (metadata + SignUpForm)
  components/
    auth/
      sign-up-form.tsx   # Sign-up form: validation, ImgBB photo upload, role cards, Google OAuth, toasts
    layout/
      navbar.tsx         # Responsive navbar: public links, role-aware links, profile dropdown
      footer.tsx         # Footer: brand, quick links, contact info, socials, copyright
    providers/
      auth-provider.tsx  # Session context backed by GET /api/auth/me + POST /api/auth/sign-out
    icons/
      google-icon.tsx    # Multicolor Google "G" mark for OAuth buttons
      social-icons.tsx   # X (new logo), Instagram, Facebook, YouTube SVGs
    logo.tsx             # Shared PizzaHub logo
    ui/                  # shadcn/ui components (button, card, avatar, input, label, dropdown-menu, sheet, loading-spinner)
  lib/
    api.ts               # Fetch helper: API_BASE_URL, JWT attachment/refresh, ApiError, api.{get,post,put,patch,delete}
    auth-client.ts       # Better Auth browser client (email/password + Google OAuth, additional fields)
    imgbb.ts             # ImgBB upload + client-side image type/size validation
    navigation.ts        # Route map, public links, role-aware links, active-link helper
    utils.ts             # cn() helper
  types/auth.ts          # AuthUser, UserRole, SignUpRole, role normalization + initials helpers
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

Better Auth browser client (`better-auth/react`) pointing at the same backend and base path `/api/auth`, with the `jwtClient()` and `inferAdditionalFields()` plugins and `credentials: "include"`. The additional-fields plugin mirrors the backend's custom user fields (`role`, `businessName`, `isBlocked`, `subscriptionPlan`) so responses are typed.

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
await signUpWithEmail({
  name,
  email,
  password,
  role: "customer", // SignUpRole: "customer" | "vendor" — never "admin"
  image: hostedImageUrl, // optional, from ImgBB
});
await signInWithGoogle("/dashboard"); // redirects to Google, then back to callbackURL
const { data, isPending } = useSession();
await signOutUser(); // also clears the cached JWT
```

## Sign-up page (`/sign-up`)

`src/app/sign-up/page.tsx` renders the client component `src/components/auth/sign-up-form.tsx`.

- **Fields:** Full Name (2–80 chars), Email, Password (min 6 chars, at least one uppercase and one lowercase letter, with a live requirement checklist and show/hide toggle), optional Profile Image, and Account Role.
- **Account Role:** Customer (default) or Vendor, chosen from two accessible card-style radio options. `SignUpRole` (`src/types/auth.ts`) and the form only ever submit `"customer"` or `"vendor"` — Admin is never offered, rendered, or submitted. Selecting a role has no effect on the Google button, which always creates a Customer account via the backend default.
- **Validation & errors:** Inline messages under each field (`aria-invalid` + `aria-describedby`) and Sonner toasts. Validation runs on blur and then live while typing; submit re-checks everything and focuses the first invalid field. Duplicate emails (`USER_ALREADY_EXISTS` / "already exists") map to the Email field, server password errors map to the Password field, and other failures show a form-level alert. Focus is restored to the flagged field once the inputs re-enable.
- **Profile image (optional):** Validated client-side (JPG, PNG, WEBP or GIF; non-empty; max 5 MB), previewed with a local object URL, and uploaded directly from the browser to ImgBB (`POST https://api.imgbb.com/1/upload?key=…`) on submit using `NEXT_PUBLIC_IMGBB_API_KEY`. The hosted URL is sent as the Better Auth `image`. If ImgBB fails or no key is configured, an inline error + toast explain the problem, no account is created, and the visitor can **Remove** the photo and submit again without one.
- **Submit flow:** Button shows `Uploading photo…` while ImgBB is uploading and `Creating account…` while Better Auth creates the account. On success the response user is written into `AuthProvider` immediately (navbar updates), a success toast appears, and the browser navigates to the role-appropriate dashboard via `getDashboardHref`: Customer → `/dashboard`, Vendor → `/vendor/dashboard`.
- **Google OAuth:** `Sign up with Google` calls `signInWithGoogle("/dashboard")` (Better Auth social provider `google`); the button shows a redirecting state until Google takes over.

### Backend requirements (`../server`)

- `emailAndPassword.minPasswordLength` is set to `6` in `server/index.js` to match the form rule (Better Auth's default of 8 would reject valid 6–7 character passwords).
- `databaseHooks.user.create.before` sanitizes the requested `role`: only `"vendor"` is kept, and anything else (including `"admin"`) becomes `"customer"`, so role escalation is blocked server-side as well as in the UI.
- Google OAuth requires `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, and the backend needs `CLIENT_ORIGIN=http://localhost:3000` in `server/.env` for credentialed requests from the Next.js dev server.
- Better Auth redirects Google sign-ups back to `callbackURL` (`/dashboard`). Dashboard routes are not built yet, so they currently 404 until those pages are added.

## UI helpers

- **`LoadingSpinner`** (`src/components/ui/loading-spinner.tsx`): brand-red spinner with `size` (`xs`–`xl`), `label`, `showLabel`, `fullPage`, and `className` props. It renders `role="status"` with an accessible label.

  ```tsx
  <LoadingSpinner />
  <LoadingSpinner size="sm" showLabel label="Saving…" />
  <LoadingSpinner fullPage label="Loading your menu…" />
  ```

- **404 page** (`src/app/not-found.tsx`): custom PizzaHub-styled "lost slice" page shown for unmatched routes and `notFound()` calls, rendered inside the global Navbar/Footer. Links back to Home and Browse Menu, plus a helpful-links card.
