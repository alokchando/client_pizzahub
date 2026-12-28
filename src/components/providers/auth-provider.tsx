"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";

import { api, ApiError } from "@/lib/api";
import { signOutUser } from "@/lib/auth-client";
import type { AuthUser } from "@/types/auth";

/** Shown when the session check fails for a reason other than "not signed in". */
export const SESSION_CHECK_ERROR_MESSAGE =
  "We couldn't verify your session right now. Check your connection and try again.";

interface AuthContextValue {
  /** Currently signed-in user, or null for guests. */
  user: AuthUser | null;
  /** True until the current session check has settled. */
  isLoading: boolean;
  /**
   * Set when the last session check failed for a non-auth reason (network
   * error, 5xx). A 401 is treated as a guest (`user: null`, `error: null`).
   */
  error: string | null;
  /**
   * Pathname the app is navigating to after an explicit sign-out. While set,
   * `ProtectedRoute` lets that navigation finish instead of bouncing the
   * just-signed-out user to `/sign-in`.
   */
  signOutRedirectPath: string | null;
  /** Re-fetch the session from `GET /api/auth/me`. */
  refresh: () => Promise<void>;
  /** Manually set the cached user (e.g. after sign-in or profile update). */
  setUser: (user: AuthUser | null) => void;
  /**
   * End the session on the backend and clear the local user.
   *
   * Pass `redirectTo` (e.g. `routes.home`) to have the provider navigate after
   * signing out. Keeping the navigation here stops it from racing the
   * protected-page guard that reacts to the cleared user.
   */
  logout: (redirectTo?: string) => Promise<void>;
}

type SessionResult =
  | { ok: true; user: AuthUser | null }
  | { ok: false; message: string };

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Fetch the current user from the backend.
 *
 * A 401 means the visitor is a guest. Any other failure (offline, timeout,
 * 5xx) is inconclusive: callers must not treat it as signed out, otherwise a
 * logged-in user reloading a protected page could be bounced to /sign-in.
 */
async function loadCurrentUser(): Promise<SessionResult> {
  try {
    // `/api/auth/*` endpoints use the session cookie, so no JWT is attached.
    // A 401 on public pages simply means the visitor is a guest.
    const data = await api.get<{ user?: AuthUser | null } | null>(
      "/api/auth/me",
      {
        auth: false,
        silentUnauthorized: true,
      }
    );
    return { ok: true, user: data?.user ?? null };
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) {
      return { ok: true, user: null };
    }
    return { ok: false, message: SESSION_CHECK_ERROR_MESSAGE };
  }
}

/** Pathname portion of an internal href (drops any `?query` / `#hash`). */
function toPathname(href: string): string {
  return href.split(/[?#]/, 1)[0] || "/";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUserState] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [signOutRedirectPath, setSignOutRedirectPath] = useState<
    string | null
  >(null);

  // Incremented on every check and on manual user updates so a slow, stale
  // session check can never overwrite a newer sign-in / sign-out.
  const checkIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    const checkId = ++checkIdRef.current;

    loadCurrentUser()
      .then((result) => {
        if (cancelled || checkId !== checkIdRef.current) return;
        if (result.ok) {
          setUserState(result.user);
          setError(null);
        } else {
          setError(result.message);
        }
        setIsLoading(false);
      })
      .catch(() => {
        if (cancelled || checkId !== checkIdRef.current) return;
        setError(SESSION_CHECK_ERROR_MESSAGE);
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Once the visitor has arrived somewhere else, the sign-out handshake is
  // over: protected pages may redirect guests to /sign-in again.
  const previousPathnameRef = useRef(pathname);
  useEffect(() => {
    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;
    setSignOutRedirectPath(null);
  }, [pathname]);

  const refresh = useCallback(async () => {
    const checkId = ++checkIdRef.current;
    setIsLoading(true);
    setError(null);

    const result = await loadCurrentUser();
    if (checkId !== checkIdRef.current) return;

    if (result.ok) {
      setUserState(result.user);
      setError(null);
    } else {
      setError(result.message);
    }
    setIsLoading(false);
  }, []);

  const setUser = useCallback((nextUser: AuthUser | null) => {
    checkIdRef.current += 1;
    setSignOutRedirectPath(null);
    setUserState(nextUser);
    setError(null);
    setIsLoading(false);
  }, []);

  const logout = useCallback(
    async (redirectTo?: string) => {
      await signOutUser();
      checkIdRef.current += 1;

      if (redirectTo) {
        // Flag the destination before clearing the user so ProtectedRoute
        // skips its /sign-in redirect while this navigation is in flight.
        const destinationPath = toPathname(redirectTo);
        setSignOutRedirectPath(
          destinationPath === pathname ? null : destinationPath
        );
        setUserState(null);
        setError(null);
        setIsLoading(false);
        router.replace(redirectTo);
        return;
      }

      setSignOutRedirectPath(null);
      setUserState(null);
      setError(null);
      setIsLoading(false);
    },
    [pathname, router]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      error,
      signOutRedirectPath,
      refresh,
      setUser,
      logout,
    }),
    [
      user,
      isLoading,
      error,
      signOutRedirectPath,
      refresh,
      setUser,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an <AuthProvider>.");
  }
  return context;
}
