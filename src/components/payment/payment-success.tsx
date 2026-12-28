"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  Crown,
  LoaderCircle,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { api, ApiError, clearAuthToken } from "@/lib/api";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { normalizeSubscriptionPlan } from "@/lib/vendor";
import type { AuthUser } from "@/types/auth";

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-12 rounded-full border-border bg-card px-6 text-sm font-semibold text-foreground hover:bg-secondary";

function getShortSessionRef(sessionId: string | null): string | null {
  if (!sessionId) return null;
  const trimmed = sessionId.trim();
  if (!trimmed) return null;
  return trimmed.length > 16 ? `${trimmed.slice(0, 8)}…${trimmed.slice(-6)}` : trimmed;
}

export function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { user, setUser } = useAuth();

  const [isChecking, setIsChecking] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const sessionRef = getShortSessionRef(searchParams.get("session_id"));

  // Read-only session check to reflect server-verified subscription status.
  // Never mutates or activates Premium on the frontend redirect.
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function checkInitialStatus() {
      try {
        const data = await api.get<{ user?: AuthUser | null } | null>(
          "/api/auth/me",
          {
            auth: false,
            silentUnauthorized: true,
            signal: controller.signal,
          }
        );
        if (!active) return;
        if (data?.user) {
          setUser(data.user);
        } else {
          clearAuthToken();
          setUser(null);
        }
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (error instanceof ApiError && error.isUnauthorized) {
          clearAuthToken();
          setUser(null);
        }
        // Non-blocking for transient errors: keep the existing session state in AuthProvider.
      } finally {
        if (active) setIsChecking(false);
      }
    }

    void checkInitialStatus();

    return () => {
      active = false;
      controller.abort();
    };
  }, [setUser]);

  const handleRefreshStatus = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);

    try {
      const data = await api.get<{ user?: AuthUser | null } | null>(
        "/api/auth/me",
        {
          auth: false,
          silentUnauthorized: true,
        }
      );
      if (data?.user) {
        setUser(data.user);
        const nextPlan = normalizeSubscriptionPlan(data.user.subscriptionPlan);
        if (nextPlan === "premium") {
          toast.success("Premium plan is active!", {
            description: "Your server-verified subscription has been updated.",
          });
        } else {
          toast.info("Still confirming with Stripe", {
            description:
              "Your account hasn't been upgraded yet. Please check again in a moment.",
          });
        }
      } else {
        clearAuthToken();
        setUser(null);
      }
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        clearAuthToken();
        setUser(null);
        return;
      }
      toast.error("Couldn't refresh status", {
        description:
          "We couldn't reach the server right now. Please try again shortly.",
      });
    } finally {
      setIsRefreshing(false);
    }
  }, [isRefreshing, setUser]);

  const plan = normalizeSubscriptionPlan(user?.subscriptionPlan);
  const isPremium = plan === "premium";

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-14 sm:px-6 sm:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-24 -left-24 size-80 rounded-full bg-pizza-basil/12 blur-3xl" />
        <div className="absolute -right-24 -bottom-28 size-96 rounded-full bg-pizza-orange/15 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 size-56 -translate-x-1/2 rounded-full bg-pizza-cheese/20 blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-xl">
        <Card className="relative items-center gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card px-6 py-10 text-center shadow-xl shadow-pizza-charcoal/[0.06] ring-0 sm:px-10 sm:py-12">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pizza-basil via-pizza-orange to-pizza-cheese"
          />

          {isChecking ? (
            <div className="flex flex-col items-center py-6">
              <LoadingSpinner size="lg" label="Checking your subscription status…" />
              <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
                Checking your subscription status…
              </h1>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                We&apos;re reading your latest account status from the server.
                Please hang tight for a moment.
              </p>
            </div>
          ) : (
            <>
              <span
                className={cn(
                  "flex size-16 items-center justify-center rounded-2xl ring-1",
                  isPremium
                    ? "bg-pizza-basil/12 text-pizza-basil ring-pizza-basil/25"
                    : "bg-pizza-orange/12 text-[#b45309] ring-pizza-orange/30"
                )}
              >
                {isPremium ? (
                  <CheckCircle2 className="size-8" aria-hidden />
                ) : (
                  <Clock className="size-8" aria-hidden />
                )}
              </span>

              <p
                className={cn(
                  "mt-5 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-[0.12em] uppercase",
                  isPremium
                    ? "border-pizza-orange/40 bg-pizza-orange/15 text-[#b45309]"
                    : "border-pizza-orange/30 bg-pizza-orange/10 text-[#b45309]"
                )}
              >
                {isPremium ? (
                  <Crown className="size-3.5" aria-hidden />
                ) : (
                  <Sparkles className="size-3.5 text-pizza-orange" aria-hidden />
                )}
                {isPremium ? "Premium Plan Active" : "Awaiting Server Confirmation"}
              </p>

              <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
                {isPremium
                  ? "Payment Successful!"
                  : "Thanks for your checkout!"}
              </h1>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                {isPremium
                  ? "Your server-verified Premium subscription is now active. You can add unlimited menu items and showcase your Premium badge."
                  : "Stripe has returned you to PizzaHub. Your Premium plan will activate automatically once our server confirms the payment webhook from Stripe."}
              </p>

              {sessionRef ? (
                <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                  Checkout ref:{" "}
                  <span className="font-mono font-semibold text-pizza-charcoal">
                    {sessionRef}
                  </span>
                </p>
              ) : null}

              {!isPremium ? (
                <div className="mt-6 w-full rounded-2xl border border-pizza-orange/25 bg-pizza-orange/[0.06] px-4 py-3 text-left text-xs leading-relaxed text-muted-foreground">
                  <p className="flex items-start gap-2">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-pizza-orange"
                      aria-hidden
                    />
                    <span>
                      For security, Premium access is never activated directly
                      from this page redirect. If confirmation takes more than a
                      few seconds, click <strong className="font-semibold text-pizza-charcoal">Refresh Status</strong> below.
                    </span>
                  </p>
                </div>
              ) : (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold text-[#276749]">
                  <span className="inline-flex items-center gap-1 rounded-full border border-pizza-basil/25 bg-pizza-basil/10 px-3 py-1">
                    <BadgeCheck className="size-3.5" aria-hidden />
                    Unlimited active items
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-pizza-basil/25 bg-pizza-basil/10 px-3 py-1">
                    <Crown className="size-3.5" aria-hidden />
                    Premium badge
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-pizza-basil/25 bg-pizza-basil/10 px-3 py-1">
                    <Sparkles className="size-3.5" aria-hidden />
                    Featured placement
                  </span>
                </div>
              )}

              <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                {isPremium ? (
                  <Button asChild className={primaryActionClass}>
                    <Link href={routes.vendorAddItem}>
                      <Plus className="size-4" aria-hidden />
                      Add Menu Item
                    </Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => void handleRefreshStatus()}
                    disabled={isRefreshing}
                    className={primaryActionClass}
                  >
                    {isRefreshing ? (
                      <LoaderCircle
                        className="size-4 animate-spin"
                        aria-hidden
                      />
                    ) : (
                      <RefreshCw className="size-4" aria-hidden />
                    )}
                    {isRefreshing ? "Checking…" : "Refresh Status"}
                  </Button>
                )}

                <Button
                  asChild
                  variant="outline"
                  className={secondaryActionClass}
                >
                  <Link href={routes.vendorDashboard}>
                    <ArrowLeft className="size-4" aria-hidden />
                    Back to Vendor Dashboard
                  </Link>
                </Button>
              </div>

              <Link
                href={routes.vendorSubscription}
                className="mt-5 rounded-sm text-xs font-bold text-pizza-red underline-offset-4 transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
              >
                View Subscription Details
              </Link>
            </>
          )}
        </Card>
      </section>
    </main>
  );
}
