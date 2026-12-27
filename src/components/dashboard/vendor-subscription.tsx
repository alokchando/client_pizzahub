"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CircleAlert,
  Crown,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api, ApiError } from "@/lib/api";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import {
  FREE_PLAN_MENU_LIMIT,
  getActiveMenuItemCount,
  normalizeSubscriptionPlan,
  normalizeVendorMenuItems,
} from "@/lib/vendor";
import { getDisplayName } from "@/types/auth";

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60 disabled:opacity-70";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const expiryFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

function formatSubscriptionExpiry(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return expiryFormatter.format(date);
}

/** Extracts a safe http(s) Stripe Checkout URL from common response shapes. */
function extractCheckoutUrl(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;

  const record = payload as Record<string, unknown>;
  const nested =
    record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>)
      : null;

  const candidates = [
    record.url,
    record.checkoutUrl,
    record.sessionUrl,
    nested?.url,
    nested?.checkoutUrl,
    nested?.sessionUrl,
  ];

  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const trimmed = candidate.trim();
    if (!trimmed) continue;

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      continue;
    }
  }

  return null;
}

const FREE_FEATURES = [
  { label: `Up to ${FREE_PLAN_MENU_LIMIT} active menu items`, included: true },
  { label: "Basic vendor dashboard & order management", included: true },
  { label: "Standard listing on Browse Menu", included: true },
  { label: "Unlimited active menu items", included: false },
  { label: "Premium vendor badge on listings", included: false },
  { label: "Featured menu placement", included: false },
] as const;

const PREMIUM_FEATURES = [
  { label: "Unlimited active menu items", included: true },
  { label: "Premium badge across your kitchen & dishes", included: true },
  { label: "Featured menu placement for more visibility", included: true },
  { label: "Full vendor dashboard & order management", included: true },
  { label: "No cap when adding seasonal specials", included: true },
] as const;

export function VendorSubscription() {
  const { user } = useAuth();
  const [usage, setUsage] = useState<{
    active: number;
    total: number;
  } | null>(null);
  const [isLoadingUsage, setIsLoadingUsage] = useState(true);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadUsage() {
      try {
        const payload = await api.get<unknown>("/api/vendor/menu", {
          signal: controller.signal,
        });
        if (!active) return;

        const items = normalizeVendorMenuItems(payload);
        setUsage({
          active: getActiveMenuItemCount(items),
          total: items.length,
        });
      } catch {
        // Usage count is informational only — never block plan comparison or upgrade.
        if (!active) return;
        setUsage(null);
      } finally {
        if (active) setIsLoadingUsage(false);
      }
    }

    void loadUsage();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const plan = normalizeSubscriptionPlan(user?.subscriptionPlan);
  const isPremium = plan === "premium";
  const displayName = user ? getDisplayName(user) : "";
  const kitchenName =
    user?.businessName?.trim() || displayName || "your kitchen";
  const formattedExpiry = formatSubscriptionExpiry(user?.subscriptionExpiresAt);

  const activeItemsCount = usage?.active ?? null;
  const totalItemsCount = usage?.total ?? null;

  const usagePercent = useMemo(() => {
    if (activeItemsCount === null) return 0;
    return Math.min(
      100,
      Math.round((activeItemsCount / FREE_PLAN_MENU_LIMIT) * 100)
    );
  }, [activeItemsCount]);

  const handleUpgrade = async () => {
    if (isRedirecting || isPremium) return;

    setIsRedirecting(true);
    setCheckoutError(null);

    try {
      const payload = await api.post<unknown>(
        "/api/payments/create-checkout-session"
      );
      const checkoutUrl = extractCheckoutUrl(payload);

      if (!checkoutUrl) {
        throw new Error(
          "We didn't receive a valid Stripe Checkout link. Please try again."
        );
      }

      toast.loading("Redirecting to Stripe Checkout…", {
        id: "stripe-checkout-redirect",
      });
      window.location.assign(checkoutUrl);
    } catch (error) {
      toast.dismiss("stripe-checkout-redirect");

      let message =
        "We couldn't start Stripe Checkout right now. Please check your connection and try again.";

      if (error instanceof ApiError) {
        if (error.isUnauthorized) {
          message =
            "Your session has expired. Please sign in again to upgrade your plan.";
        } else if (error.isForbidden) {
          message =
            error.message ||
            "Only eligible vendor accounts can upgrade to Premium.";
        } else {
          message = error.message || message;
        }
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }

      setCheckoutError(message);
      toast.error("Couldn't start checkout", { description: message });
      setIsRedirecting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <Store className="size-3.5 text-pizza-orange" aria-hidden />
            Vendor Dashboard
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Subscription &amp; Plans
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Compare plans for {kitchenName} and unlock unlimited menu listings,
            a Premium badge, and featured menu placement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.vendorDashboard}>Overview</Link>
          </Button>
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.vendorMyItems}>
              <UtensilsCrossed className="size-4" aria-hidden />
              My Items
            </Link>
          </Button>
        </div>
      </header>

      {/* Current plan & active items summary */}
      <section
        aria-label="Current subscription status"
        className={cn(
          "mt-8 rounded-3xl border p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6",
          isPremium
            ? "border-pizza-orange/40 bg-gradient-to-br from-pizza-orange/10 via-card to-pizza-cheese/20"
            : "border-border/80 bg-card"
        )}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1",
                isPremium
                  ? "bg-gradient-to-br from-pizza-orange/25 to-pizza-cheese/40 text-[#b45309] ring-pizza-orange/35"
                  : "bg-muted text-muted-foreground ring-border"
              )}
            >
              {isPremium ? (
                <Crown className="size-6" aria-hidden />
              ) : (
                <Sparkles className="size-6 text-pizza-orange" aria-hidden />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal">
                  {isPremium ? "Premium Plan" : "Free Plan"}
                </h2>
                <span
                  data-plan={plan}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[0.6875rem] font-bold tracking-wide uppercase",
                    isPremium
                      ? "border-pizza-orange/40 bg-pizza-orange/15 text-[#b45309]"
                      : "border-border bg-muted text-muted-foreground"
                  )}
                >
                  {isPremium ? (
                    <Crown className="size-3" aria-hidden />
                  ) : null}
                  Active
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {isPremium
                  ? formattedExpiry
                    ? `Unlimited active items enabled · Valid through ${formattedExpiry}.`
                    : "Unlimited active items, Premium badge, and featured menu placement are enabled."
                  : `You can publish up to ${FREE_PLAN_MENU_LIMIT} active menu items on the Free plan.`}
              </p>
            </div>
          </div>

          <div className="w-full shrink-0 sm:w-64">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span>Active Menu Items</span>
              <span className="font-heading text-sm font-extrabold text-pizza-charcoal tabular-nums">
                {isLoadingUsage
                  ? "…"
                  : activeItemsCount === null
                    ? "—"
                    : isPremium
                      ? `${activeItemsCount} / Unlimited`
                      : `${activeItemsCount} / ${FREE_PLAN_MENU_LIMIT}`}
              </span>
            </div>
            {!isPremium ? (
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-300",
                    activeItemsCount !== null &&
                      activeItemsCount >= FREE_PLAN_MENU_LIMIT
                      ? "bg-pizza-red"
                      : "bg-gradient-to-r from-pizza-orange to-pizza-red"
                  )}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
            ) : (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-pizza-basil">
                <BadgeCheck className="size-4 shrink-0" aria-hidden />
                No active item limit
              </p>
            )}
            {!isLoadingUsage && totalItemsCount !== null ? (
              <p className="mt-1.5 text-[0.6875rem] font-medium text-muted-foreground tabular-nums">
                {totalItemsCount}{" "}
                {totalItemsCount === 1 ? "total item" : "total items"} in your
                menu
              </p>
            ) : null}
          </div>
        </div>
      </section>

      {checkoutError ? (
        <div
          id="subscription-checkout-error"
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3.5 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div className="min-w-0">
            <p className="font-bold">Couldn&apos;t open Stripe Checkout</p>
            <p className="mt-0.5 leading-relaxed">{checkoutError}</p>
          </div>
        </div>
      ) : null}

      {/* Plan comparison cards */}
      <section
        aria-label="Compare vendor plans"
        className="mt-6 grid gap-6 lg:grid-cols-2"
      >
        {/* Free card */}
        <Card className="flex flex-col rounded-3xl border border-border/80 bg-card p-6 shadow-sm shadow-pizza-charcoal/[0.04] ring-0 sm:p-7">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <Sparkles className="size-3.5 text-pizza-orange" aria-hidden />
                Starter
              </p>
              <h2 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
                Free
              </h2>
            </div>
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-bold",
                !isPremium
                  ? "border-pizza-orange/30 bg-pizza-orange/10 text-[#b45309]"
                  : "border-border bg-muted text-muted-foreground"
              )}
            >
              {!isPremium ? "Current Plan" : "Included"}
            </span>
          </div>

          <div className="mt-4 border-b border-border/70 pb-5">
            <p className="font-heading text-4xl font-extrabold tracking-tight text-pizza-charcoal">
              $0
              <span className="ml-1.5 text-sm font-semibold text-muted-foreground">
                forever free
              </span>
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Everything you need to launch your kitchen and take initial
              orders.
            </p>
          </div>

          <ul className="mt-5 flex-1 space-y-3 text-sm">
            {FREE_FEATURES.map((feature) => (
              <li
                key={feature.label}
                className={cn(
                  "flex items-start gap-2.5",
                  feature.included
                    ? "text-pizza-charcoal"
                    : "text-muted-foreground/65 line-through"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full",
                    feature.included
                      ? "bg-pizza-basil/12 text-pizza-basil"
                      : "bg-muted text-muted-foreground/60"
                  )}
                >
                  {feature.included ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : (
                    <X className="size-3.5" aria-hidden />
                  )}
                </span>
                <span>{feature.label}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 pt-2">
            <Button
              type="button"
              variant="outline"
              disabled
              className="h-12 w-full rounded-full border-border bg-muted/40 text-sm font-semibold text-muted-foreground"
            >
              {!isPremium ? "Your Current Plan" : "Included with Premium"}
            </Button>
          </div>
        </Card>

        {/* Premium card */}
        <Card className="relative flex flex-col overflow-hidden rounded-3xl border border-pizza-orange/45 bg-gradient-to-br from-card via-card to-pizza-orange/[0.08] p-6 shadow-lg shadow-pizza-orange/10 ring-1 ring-pizza-orange/25 sm:p-7">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pizza-red via-pizza-orange to-pizza-cheese"
          />

          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-[#b45309] uppercase">
                <Crown className="size-3.5 text-pizza-orange" aria-hidden />
                Growth
              </p>
              <h2 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
                Premium
              </h2>
            </div>
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-bold",
                isPremium
                  ? "border-pizza-basil/30 bg-pizza-basil/12 text-[#276749]"
                  : "border-pizza-orange/40 bg-pizza-orange/15 text-[#b45309]"
              )}
            >
              {isPremium ? "Current Plan" : "Recommended"}
            </span>
          </div>

          <div className="mt-4 border-b border-pizza-orange/20 pb-5">
            <p className="font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal sm:text-3xl">
              Premium Vendor Access
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Full plan pricing and billing details are displayed securely in
              Stripe Checkout before you confirm.
            </p>
          </div>

          <ul className="mt-5 flex-1 space-y-3 text-sm font-medium text-pizza-charcoal">
            {PREMIUM_FEATURES.map((feature) => (
              <li key={feature.label} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-pizza-orange/15 text-[#b45309]">
                  <Check className="size-3.5" aria-hidden />
                </span>
                <span>{feature.label}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 pt-2">
            {isPremium ? (
              <div className="space-y-3">
                <p className="flex items-center justify-center gap-2 rounded-full border border-pizza-basil/30 bg-pizza-basil/10 px-4 py-2.5 text-sm font-bold text-[#276749]">
                  <BadgeCheck className="size-4.5 shrink-0" aria-hidden />
                  Premium is Active
                </p>
                <Button asChild className={cn(primaryActionClass, "w-full")}>
                  <Link href={routes.vendorAddItem}>
                    <Plus className="size-4" aria-hidden />
                    Add Unlimited Menu Items
                  </Link>
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                id="upgrade-to-premium-button"
                onClick={() => void handleUpgrade()}
                disabled={isRedirecting}
                className={cn(primaryActionClass, "w-full")}
              >
                {isRedirecting ? (
                  <>
                    <LoaderCircle
                      className="size-4.5 animate-spin"
                      aria-hidden
                    />
                    Redirecting to Stripe…
                  </>
                ) : (
                  <>
                    <Crown className="size-4.5" aria-hidden />
                    Upgrade to Premium
                    <ArrowRight className="size-4" aria-hidden />
                  </>
                )}
              </Button>
            )}
          </div>
        </Card>
      </section>

      {/* Security note */}
      <footer className="mt-6 flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/35 px-4 py-3.5 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 sm:items-center">
          <ShieldCheck
            className="mt-0.5 size-4 shrink-0 text-pizza-basil sm:mt-0"
            aria-hidden
          />
          <span>
            Payments are processed securely by Stripe. Your Premium status is
            activated automatically on the server once Stripe confirms your
            payment.
          </span>
        </p>
      </footer>
    </div>
  );
}
