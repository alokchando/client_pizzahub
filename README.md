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
    sign-in/page.tsx     # /sign-in page (metadata + SignInForm)
    sign-up/page.tsx     # /sign-up page (metadata + SignUpForm)
  components/
    auth/
      field-error.tsx    # Shared inline field error (role="alert") used by auth forms
      protected-route.tsx # Reusable auth/role guard: loading, guest redirect, 403, blocked-account, retry screens
      sign-in-form.tsx   # Sign-in form: email/password, Google OAuth, role-based redirect, toasts
      sign-up-form.tsx   # Sign-up form: validation, ImgBB photo upload, role cards, Google OAuth, toasts
    layout/
      navbar.tsx         # Responsive navbar: public links, role-aware links, profile dropdown
      footer.tsx         # Footer: brand, quick links, contact info, socials, copyright
    providers/
      auth-provider.tsx  # Session context: GET /api/auth/me (401 = guest, other errors = retryable), logout(redirectTo?), JWT clearing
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
- `AuthProvider` loads the session once from `GET /api/auth/me` (with credentials) and signs out via `POST /api/auth/sign-out`. For the backend to accept requests from the Next.js dev server, set `CLIENT_ORIGIN=http://localhost:3000` in `server/.env`.
  - Only a `401` counts as "guest" (`user: null`). Network failures, timeouts and `5xx` responses set `error` instead, so a logged-in user reloading a protected page is never mistaken for signed out. `refresh()` retries the check.
  - `logout()` clears the session and the cached JWT. Pass a destination (`logout(routes.home)`) to have the provider navigate after sign-out; doing it there keeps the navigation from racing `ProtectedRoute`'s guest redirect. Navbar **Logout** and the blocked-account **Sign out** button both use this.
  - Protect pages with the `ProtectedRoute` wrapper described below.
- Route paths are centralized in `src/lib/navigation.ts` and should match the pages as they are added:

| Page | Route |
| --- | --- |
| Home / Browse Menu | `/` / `/menu` |
| Sign In / Sign Up | `/sign-in` / `/sign-up` |
| Customer dashboard / orders | `/dashboard/customer`, `/orders` |
| Vendor dashboard / pages | `/dashboard/vendor`, `/vendor/menu`, `/vendor/orders` |
| Admin dashboard / pages | `/dashboard/admin`, `/admin/users`, `/admin/menu`, `/admin/transactions` |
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
await signInWithGoogle(routes.signIn); // redirects to Google, then back to callbackURL
const { data, isPending } = useSession();
await signOutUser(); // also clears the cached JWT
```

## Sign-in page (`/sign-in`)

`src/app/sign-in/page.tsx` renders the client component `src/components/auth/sign-in-form.tsx`.

- **Fields:** Email and Password (min 6 chars, with a show/hide toggle), plus a Google OAuth button. The validation matches the sign-up form (`aria-invalid` + `aria-describedby` + inline `FieldError`); errors clear live once the visitor edits a field.
- **Loading states:** Submit shows `Signing in…` with a spinner while Better Auth verifies the credentials; the Google button shows `Redirecting to Google…` until the browser leaves for Google. All inputs and buttons are disabled while either is in flight.
- **Error handling:** Validation failures and server failures show a form-level alert (`#signin-form-error`) and a Sonner error toast. `INVALID_EMAIL_OR_PASSWORD` / invalid-credential responses map to "Incorrect email or password…" with focus returned to the Password field once the inputs re-enable; email-verification and rate-limit codes get dedicated messages; unexpected errors and network failures fall back to a generic message with the server text when available.
- **Success & role-based redirect:** On a successful email sign-in, the returned user (including the custom `role` field) is written into `AuthProvider` immediately so the navbar updates, a Sonner success toast (`Welcome back, {firstName}!` / `Signed in as {role}.`) appears, and the browser is sent via `router.replace` + `router.refresh` to:
  - Admin → `/dashboard/admin`
  - Vendor → `/dashboard/vendor`
  - Customer → `/dashboard/customer` (default for missing/unknown roles)
- **Google OAuth:** `Sign in with Google` stores a session marker, calls `signInWithGoogle("/sign-in")` and keeps the button loading until Google takes over. Because the role is only known after the OAuth round-trip, Better Auth returns to `/sign-in`; the form's redirect effect waits for `AuthProvider` to load the session, shows a "Signed in with Google!" toast, and replaces the URL with the role's dashboard. If the visitor returns without a session, the marker is cleared and an error toast explains that Google sign-in wasn't completed.
- **Already signed in:** Visiting `/sign-in` with an active session (or returning from Google) shows a centered "You're already signed in" status card with a spinner and redirects to the same role-based destination. Unknown or missing roles normalize to `customer` via `normalizeUserRole`.

## ProtectedRoute (auth + role guard)

`src/components/auth/protected-route.tsx` exports `ProtectedRoute`, a client wrapper for any page or layout that needs a signed-in user, a specific role, or both. It reads the session from `AuthProvider` and never renders children until access is confirmed.

```tsx
import { ProtectedRoute } from "@/components/auth/protected-route";

// Any signed-in, non-blocked user
export default function OrdersPage() {
  return (
    <ProtectedRoute>
      <OrdersContent />
    </ProtectedRoute>
  );
}

// Only vendors and admins
export default function AdminMenuPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminMenuContent />
    </ProtectedRoute>
  );
}
```

| Prop | Type | Default | Purpose |
| --- | --- | --- | --- |
| `children` | `ReactNode` | — | Rendered only after auth + role + blocked checks pass. |
| `allowedRoles` | `readonly UserRole[]` | — (any role) | Roles permitted to view the page. Omit or pass an empty array to allow any signed-in, non-blocked user. |
| `redirectTo` | `string` | `routes.signIn` (`/sign-in`) | Where guests are sent. Custom values are respected; protected pages `router.replace` to it. |
| `loadingFallback` | `ReactNode` | built-in spinner card | Replaces the "Checking your session…" screen while the initial check is in flight. |

**Decision order** (the first match wins):

1. **Checking** — `isLoading && !user`: show the spinner card (or `loadingFallback`). Nothing is rendered and no redirect happens yet, so reloading while logged in never flashes a 403/redirect or bounces to `/sign-in` before `/api/auth/me` answers.
2. **Inconclusive check** — `error && !user` (offline, timeout, `5xx`): show "We couldn't verify your session" with **Try again** (`refresh()`) and **Back to Home**. The URL is kept; only a real `401` means guest.
3. **Guest** — `user === null`: `router.replace(redirectTo)` (no history entry left behind for the protected page) behind a brief "Redirecting to sign in…" status card.
4. **Blocked** — `user.isBlocked === true`: show the "Your account has been blocked" card with the account email, a `mailto:hello@pizzahub.com` contact link, **Sign out** (calls `logout(routes.home)`, shows `Signing out…`, error toast + retry on failure) and **Back to Home**. This is checked before roles, so blocked users see the blocked message even on pages their role could otherwise open or that they could not open.
5. **Role mismatch** — `allowedRoles` is set and the normalized role is not in it: show a branded **403** screen ("This kitchen is off-limits.") naming the user's current role, with **Go to My Dashboard** (`getDashboardHref(role)`) and **Back to Home**. The URL is not changed.
6. Otherwise render `children`.

Roles are normalized with `normalizeUserRole`, so missing, `null` or unknown roles are treated as `customer` (and casing like `"ADMIN"` is handled). While an explicit `logout(redirectTo)` navigation is in flight the guard shows a transient "Signing you out…" card and lets that navigation finish instead of hijacking it with `/sign-in`.

> `ProtectedRoute` is a UI convenience, not a security boundary: backend endpoints must still verify the session and enforce role/blocked rules for every API call.

## Sign-up page (`/sign-up`)

`src/app/sign-up/page.tsx` renders the client component `src/components/auth/sign-up-form.tsx`.

- **Fields:** Full Name (2–80 chars), Email, Password (min 6 chars, at least one uppercase and one lowercase letter, with a live requirement checklist and show/hide toggle), optional Profile Image, and Account Role.
- **Account Role:** Customer (default) or Vendor, chosen from two accessible card-style radio options. `SignUpRole` (`src/types/auth.ts`) and the form only ever submit `"customer"` or `"vendor"` — Admin is never offered, rendered, or submitted. Selecting a role has no effect on the Google button, which always creates a Customer account via the backend default.
- **Validation & errors:** Inline messages under each field (`aria-invalid` + `aria-describedby`) and Sonner toasts. Validation runs on blur and then live while typing; submit re-checks everything and focuses the first invalid field. Duplicate emails (`USER_ALREADY_EXISTS` / "already exists") map to the Email field, server password errors map to the Password field, and other failures show a form-level alert. Focus is restored to the flagged field once the inputs re-enable.
- **Profile image (optional):** Validated client-side (JPG, PNG, WEBP or GIF; non-empty; max 5 MB), previewed with a local object URL, and uploaded directly from the browser to ImgBB (`POST https://api.imgbb.com/1/upload?key=…`) on submit using `NEXT_PUBLIC_IMGBB_API_KEY`. The hosted URL is sent as the Better Auth `image`. If ImgBB fails or no key is configured, an inline error + toast explain the problem, no account is created, and the visitor can **Remove** the photo and submit again without one.
- **Submit flow:** Button shows `Uploading photo…` while ImgBB is uploading and `Creating account…` while Better Auth creates the account. On success the response user is written into `AuthProvider` immediately (navbar updates), a success toast appears, and the browser navigates to the role-appropriate dashboard via `getDashboardHref`: Customer → `/dashboard/customer`, Vendor → `/dashboard/vendor`.
- **Google OAuth:** `Sign up with Google` calls `signInWithGoogle(getDashboardHref("customer"))` (`/dashboard/customer`; Better Auth social provider `google`); the button shows a redirecting state until Google takes over.

### Backend requirements (`../server`)

- `emailAndPassword.minPasswordLength` is set to `6` in `server/index.js` to match the form rule (Better Auth's default of 8 would reject valid 6–7 character passwords).
- `databaseHooks.user.create.before` sanitizes the requested `role`: only `"vendor"` is kept, and anything else (including `"admin"`) becomes `"customer"`, so role escalation is blocked server-side as well as in the UI.
- Google OAuth requires `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, and the backend needs `CLIENT_ORIGIN=http://localhost:3000` in `server/.env` for credentialed requests from the Next.js dev server.
- Better Auth redirects Google sign-ups back to `callbackURL` (`/dashboard/customer`) and the sign-in Google flow back to `/sign-in`. The dashboard routes (`/dashboard/customer`, `/dashboard/vendor`, `/dashboard/admin`) are not built yet, so they currently 404 until those pages are added.
- Sign-in needs no extra backend configuration: Better Auth's email/password sign-in returns the user with custom fields (`role`, `businessName`, `isBlocked`) when `inferAdditionalFields` is configured on the client, and `/api/auth/me` exposes the same fields for session restoration.
- `ProtectedRoute` relies on `/api/auth/me` responses carrying `role` and `isBlocked`; make sure the `/api/auth/me` route on the server includes both (it already returns the full user), and that `isBlocked` stays a boolean so blocked accounts can be stopped in the UI. The backend should also reject requests from blocked users with `403`.

## UI helpers

- **`LoadingSpinner`** (`src/components/ui/loading-spinner.tsx`): brand-red spinner with `size` (`xs`–`xl`), `label`, `showLabel`, `fullPage`, and `className` props. It renders `role="status"` with an accessible label.

  ```tsx
  <LoadingSpinner />
  <LoadingSpinner size="sm" showLabel label="Saving…" />
  <LoadingSpinner fullPage label="Loading your menu…" />
  ```

- **404 page** (`src/app/not-found.tsx`): custom PizzaHub-styled "lost slice" page shown for unmatched routes and `notFound()` calls, rendered inside the global Navbar/Footer. Links back to Home and Browse Menu, plus a helpful-links card.
