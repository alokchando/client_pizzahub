"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { api } from "@/lib/api";
import { signOutUser } from "@/lib/auth-client";
import type { AuthUser } from "@/types/auth";

interface AuthContextValue {
  /** Currently signed-in user, or null for guests. */
  user: AuthUser | null;
  /** True until the initial session check has settled. */
  isLoading: boolean;
  /** Re-fetch the session from `GET /api/auth/me`. */
  refresh: () => Promise<void>;
  /** Manually set the cached user (e.g. after sign-in or profile update). */
  setUser: (user: AuthUser | null) => void;
  /** End the session on the backend and clear the local user. */
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Fetch the current user from the backend; resolves to null for guests/errors. */
async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    // `/api/auth/*` endpoints use the session cookie, so no JWT is attached.
    const data = await api.get<{ user?: AuthUser | null }>("/api/auth/me", {
      auth: false,
    });
    return data.user ?? null;
  } catch {
    // 401 for guests, or backend unreachable — treat the visitor as a guest.
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    fetchCurrentUser().then((nextUser) => {
      if (cancelled) return;
      setUser(nextUser);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const refresh = useCallback(async () => {
    const nextUser = await fetchCurrentUser();
    setUser(nextUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, refresh, setUser, logout }),
    [user, isLoading, refresh, logout]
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
