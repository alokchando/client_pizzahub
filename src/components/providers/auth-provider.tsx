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

import { API_BASE_URL } from "@/lib/api";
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
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { user?: AuthUser | null };
    return data.user ?? null;
  } catch {
    // Backend unreachable — treat the visitor as a guest.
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
    const response = await fetch(`${API_BASE_URL}/api/auth/sign-out`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      throw new Error(`Sign out failed with status ${response.status}`);
    }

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
