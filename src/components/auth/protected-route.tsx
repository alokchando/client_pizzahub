"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Ban,
  Home,
  LayoutDashboard,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  Pizza,
  RefreshCw,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { getDashboardHref, roleLabels, routes } from "@/lib/navigation";
import {
  normalizeUserRole,
  type AuthUser,
  type UserRole,
} from "@/types/auth";

export interface ProtectedRouteProps {
  children: ReactNode;
  /**
   * Roles allowed to view the content. Omit (or pass an empty array) to allow
   * any signed-in, non-blocked user.
   */
  allowedRoles?: readonly UserRole[];
  /** Where unauthenticated visitors are sent. @default "/sign-in" */
  redirectTo?: string;
  /** Custom UI shown while the session is being verified. */
  loadingFallback?: ReactNode;
}

/* -------------------------------------------------------------------------- */
/*                              Shared status UI                              */
/* -------------------------------------------------------------------------- */

function StatusShell({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-pizza-orange/15 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 size-56 -translate-x-1/2 rounded-full bg-pizza-cheese/20 blur-3xl" />
      </div>
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        {children}
      </section>
    </main>
  );
}

const statusCardClass =
  "w-full items-center gap-0 rounded-3xl px-6 py-10 text-center ring-1 ring-border/80 shadow-xl shadow-pizza-charcoal/[0.06]";

const secondaryButtonClass =
  "h-12 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary";

/* -------------------------------------------------------------------------- */
/*                              Session screens                               */
/* -------------------------------------------------------------------------- */

function SessionLoadingScreen() {
  return (
    <StatusShell>
      <Card className={`${statusCardClass} max-w-md`}>
        <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-red text-white shadow-lg shadow-pizza-red/25">
          <Pizza className="size-7" aria-hidden />
        </span>
        <LoadingSpinner
          className="mt-5"
          size="md"
          label="Checking your session…"
        />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
          Checking your session…
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
          Hang tight while we confirm you&apos;re signed in.
        </p>
      </Card>
    </StatusShell>
  );
}

function RedirectingToSignInScreen() {
  return (
    <StatusShell>
      <Card className={`${statusCardClass} max-w-md`}>
        <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/12 text-pizza-orange ring-1 ring-pizza-orange/20">
          <LockKeyhole className="size-7" aria-hidden />
        </span>
        <LoadingSpinner
          className="mt-5"
          size="md"
          label="Redirecting to sign in…"
        />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
          Redirecting to sign in…
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
          You need to be signed in to view this page.
        </p>
      </Card>
    </StatusShell>
  );
}

function SigningOutScreen() {
  return (
    <StatusShell>
      <Card className={`${statusCardClass} max-w-md`}>
        <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/12 text-pizza-orange ring-1 ring-pizza-orange/20">
          <LogOut className="size-7" aria-hidden />
        </span>
        <LoadingSpinner
          className="mt-5"
          size="md"
          label="Signing you out…"
        />
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
          Signing you out…
        </h1>
        <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
          See you again soon — come back hungry!
        </p>
      </Card>
    </StatusShell>
  );
}

function SessionErrorScreen({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <StatusShell>
      <Card role="alert" className={`${statusCardClass} max-w-lg`}>
        <span className="flex size-16 items-center justify-center rounded-full bg-pizza-orange/12 text-pizza-orange ring-8 ring-pizza-orange/10">
          <WifiOff className="size-8" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-balance text-foreground sm:text-3xl">
          We couldn&apos;t verify your session
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
          {message} You haven&apos;t been signed out.
        </p>
        <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button
            type="button"
            size="lg"
            onClick={onRetry}
            className="h-12 rounded-full px-6 text-base font-semibold shadow-lg shadow-pizza-red/20"
          >
            <RefreshCw className="size-4.5" aria-hidden />
            Try again
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className={secondaryButtonClass}
          >
            <Link href={routes.home}>
              <Home className="size-4.5 text-pizza-orange" aria-hidden />
              Back to Home
            </Link>
          </Button>
        </div>
      </Card>
    </StatusShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                             403 Forbidden UI                               */
/* -------------------------------------------------------------------------- */

function Forbidden403Screen({ role }: { role: UserRole }) {
  return (
    <StatusShell>
      <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-card/80 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange uppercase shadow-sm backdrop-blur-sm">
        <ShieldAlert className="size-3.5" aria-hidden />
        Error 403 · Access denied
      </span>

      <div
        aria-hidden
        className="mt-8 flex items-center justify-center gap-1 font-heading text-[5.5rem] leading-none font-extrabold tracking-tighter text-pizza-charcoal select-none sm:gap-2 sm:text-[8rem]"
      >
        <span>4</span>
        <span className="relative mx-1 inline-flex size-20 items-center justify-center rounded-full bg-pizza-red text-white shadow-xl shadow-pizza-red/30 ring-8 ring-pizza-red/10 sm:mx-2 sm:size-28">
          <ShieldAlert className="size-10 sm:size-14" strokeWidth={1.75} />
        </span>
        <span>3</span>
      </div>

      <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
        This kitchen is off-limits.
      </h1>
      <p className="mt-4 max-w-lg text-base leading-relaxed text-balance text-muted-foreground sm:text-lg">
        You&apos;re signed in with the{" "}
        <strong className="font-semibold text-foreground">
          {roleLabels[role]}
        </strong>{" "}
        role, which doesn&apos;t have permission to view this page. We&apos;ll
        keep the oven warm back on your own dashboard.
      </p>

      <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button
          asChild
          size="lg"
          className="h-12 rounded-full px-6 text-base font-semibold shadow-lg shadow-pizza-red/20"
        >
          <Link href={getDashboardHref(role)}>
            <LayoutDashboard className="size-4.5" aria-hidden />
            Go to My Dashboard
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          size="lg"
          className={secondaryButtonClass}
        >
          <Link href={routes.home}>
            <ArrowLeft className="size-4.5 text-pizza-orange" aria-hidden />
            Back to Home
          </Link>
        </Button>
      </div>
    </StatusShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                            Blocked account UI                              */
/* -------------------------------------------------------------------------- */

function BlockedAccountScreen({ user }: { user: AuthUser }) {
  const router = useRouter();
  const { logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      // The provider navigates after signing out so this screen's own
      // navigation can't race the guard's redirect to /sign-in.
      await logout(routes.home);
      toast.success("Signed out", {
        description:
          "Your account is blocked. Contact support if you think this is a mistake.",
      });
      router.refresh();
    } catch {
      toast.error("Couldn't sign you out", {
        description: "Please check your connection and try again.",
      });
      setIsSigningOut(false);
    }
  };

  const email = user.email?.trim();

  return (
    <StatusShell>
      <Card role="alert" className={`${statusCardClass} max-w-xl`}>
        <span className="flex size-16 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/10">
          <Ban className="size-8" aria-hidden />
        </span>
        <span className="mt-6 inline-flex items-center gap-2 rounded-full border border-destructive/25 bg-destructive/5 px-3.5 py-1.5 text-[0.6875rem] font-bold tracking-[0.16em] text-destructive uppercase">
          Account blocked
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
          Your account has been blocked
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-balance text-muted-foreground">
          Access to the PizzaHub account{email ? ` for ${email}` : ""} has been
          restricted, so ordering, selling and dashboard pages are unavailable.
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Think this is a mistake? Contact our team at{" "}
          <a
            href="mailto:hello@pizzahub.com"
            className="font-semibold text-pizza-red underline-offset-4 transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            hello@pizzahub.com
          </a>{" "}
          and we&apos;ll take another look.
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button
            type="button"
            size="lg"
            onClick={() => void handleSignOut()}
            disabled={isSigningOut}
            className="h-12 rounded-full px-6 text-base font-semibold shadow-lg shadow-pizza-red/20"
          >
            {isSigningOut ? (
              <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
            ) : (
              <LogOut className="size-4.5" aria-hidden />
            )}
            {isSigningOut ? "Signing out…" : "Sign out"}
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className={secondaryButtonClass}
          >
            <Link href={routes.home}>
              <Home className="size-4.5 text-pizza-orange" aria-hidden />
              Back to Home
            </Link>
          </Button>
        </div>
      </Card>
    </StatusShell>
  );
}

/* -------------------------------------------------------------------------- */
/*                               ProtectedRoute                               */
/* -------------------------------------------------------------------------- */

/**
 * Client-side auth gate for pages and layouts that require a signed-in user.
 *
 * - Waits for `AuthProvider`'s session check on reload before deciding anything,
 *   so logged-in users never flash or get bounced to /sign-in while `/api/auth/me`
 *   is still in flight.
 * - Guests are sent to `redirectTo` (default `/sign-in`) with `router.replace`.
 * - Inconclusive session checks (offline / 5xx) show a retry card instead of
 *   treating the visitor as signed out.
 * - Blocked accounts (`user.isBlocked === true`) see a clear blocked-account
 *   message with a sign-out action, before any role check.
 * - Signed-in users without one of `allowedRoles` get a branded 403 screen.
 *
 * Note: this guards UI access only. Backend endpoints must still enforce
 * authentication and authorization for sensitive data.
 */
export function ProtectedRoute({
  children,
  allowedRoles,
  redirectTo = routes.signIn,
  loadingFallback,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, isLoading, error, refresh, signOutRedirectPath } = useAuth();
  const redirectedToRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    if (error || user) {
      redirectedToRef.current = null;
      return;
    }

    // An explicit sign-out is already navigating elsewhere (e.g. home): let
    // that finish instead of hijacking it with a /sign-in redirect.
    if (signOutRedirectPath) return;

    if (redirectedToRef.current === redirectTo) return;
    redirectedToRef.current = redirectTo;
    router.replace(redirectTo);
  }, [isLoading, error, user, redirectTo, router, signOutRedirectPath]);

  // Initial session check (or a retry): never redirect or render protected
  // content while the answer is still unknown.
  if (isLoading && !user) {
    return <>{loadingFallback ?? <SessionLoadingScreen />}</>;
  }

  // Network/server failure while checking the session: keep the user here.
  if (error && !user) {
    return (
      <SessionErrorScreen message={error} onRetry={() => void refresh()} />
    );
  }

  // Guest: either an explicit sign-out is taking them elsewhere, or the effect
  // above is redirecting to `redirectTo`. Both are transient status screens.
  if (!user) {
    return signOutRedirectPath ? (
      <SigningOutScreen />
    ) : (
      <RedirectingToSignInScreen />
    );
  }

  // Blocked accounts are stopped before role checks so they always get the
  // clear blocked message.
  if (user.isBlocked === true) {
    return <BlockedAccountScreen user={user} />;
  }

  const role = normalizeUserRole(user.role);
  const normalizedAllowedRoles =
    allowedRoles && allowedRoles.length > 0
      ? allowedRoles.map((allowedRole) => normalizeUserRole(allowedRole))
      : null;

  if (normalizedAllowedRoles && !normalizedAllowedRoles.includes(role)) {
    return <Forbidden403Screen role={role} />;
  }

  return <>{children}</>;
}
