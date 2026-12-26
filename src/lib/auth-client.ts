import {
  inferAdditionalFields,
  jwtClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { API_BASE_URL, clearAuthToken, getAuthToken } from "@/lib/api";
import type { SignUpRole } from "@/types/auth";

/**
 * Better Auth browser client for PizzaHub.
 *
 * Talks to the Express backend at `NEXT_PUBLIC_API_URL` (default http://localhost:3001)
 * under the default `/api/auth` base path, sending the session cookie on every call.
 *
 * Supported sign-in methods (configured on the server):
 * - Email + password: `signInWithEmail` / `signUpWithEmail`
 * - Google OAuth: `signInWithGoogle`
 */
export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
  basePath: "/api/auth",
  plugins: [
    jwtClient(),
    // Mirror the backend's custom user fields so `user.role`, `image`, etc. are typed.
    inferAdditionalFields({
      user: {
        role: { type: "string" },
        businessName: { type: "string" },
        isBlocked: { type: "boolean" },
        subscriptionPlan: { type: "string" },
      },
    }),
  ],
  fetchOptions: {
    credentials: "include",
  },
});

/** Better Auth session hook: `const { data, isPending, error, refetch } = useSession()`. */
export const { useSession } = authClient;

export type AuthSession = typeof authClient.$Infer.Session;

export interface EmailSignInInput {
  email: string;
  password: string;
  rememberMe?: boolean;
  callbackURL?: string;
}

export interface EmailSignUpInput {
  name: string;
  email: string;
  password: string;
  image?: string;
  /** PizzaHub account type; defaults to "customer" on the server. Never "admin". */
  role?: SignUpRole;
  /** Business name for vendor accounts. */
  businessName?: string;
  rememberMe?: boolean;
  callbackURL?: string;
}

/** Sign in with email + password. Returns Better Auth's `{ data, error }` result. */
export async function signInWithEmail(input: EmailSignInInput) {
  return authClient.signIn.email({
    email: input.email,
    password: input.password,
    ...(input.rememberMe !== undefined ? { rememberMe: input.rememberMe } : {}),
    ...(input.callbackURL ? { callbackURL: input.callbackURL } : {}),
  });
}

type SignUpEmailPayload = Parameters<typeof authClient.signUp.email>[0];

/**
 * Create an account with email + password.
 * `role` and `businessName` are custom user fields registered on the backend.
 */
export async function signUpWithEmail(input: EmailSignUpInput) {
  return authClient.signUp.email(input as unknown as SignUpEmailPayload);
}

/** Start the Google OAuth flow. Better Auth redirects back to `callbackURL`. */
export async function signInWithGoogle(callbackURL = "/") {
  return authClient.signIn.social({
    provider: "google",
    callbackURL,
  });
}

/**
 * Sign out, clearing both the Better Auth session cookie on the server and
 * the cached JWT used by `lib/api.ts`.
 */
export async function signOutUser() {
  const result = await authClient.signOut();
  if (result.error) {
    throw new Error(result.error.message || "Failed to sign out");
  }
  clearAuthToken();
  return result;
}

/** Get a fresh JWT for API calls (also handled automatically by `lib/api.ts`). */
export function getJwtToken(options: { forceRefresh?: boolean } = {}) {
  return getAuthToken(options);
}

export { clearAuthToken };
