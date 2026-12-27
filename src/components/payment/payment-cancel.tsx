"use client";

import Link from "next/link";
import { ArrowLeft, Crown, Sparkles, XCircle } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { routes } from "@/lib/navigation";
import { normalizeSubscriptionPlan } from "@/lib/vendor";

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-12 rounded-full border-border bg-card px-6 text-sm font-semibold text-foreground hover:bg-secondary";

export function PaymentCancelContent() {
  const { user } = useAuth();
  const plan = normalizeSubscriptionPlan(user?.subscriptionPlan);
  const isPremium = plan === "premium";

  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-14 sm:px-6 sm:py-20">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-24 -left-24 size-80 rounded-full bg-pizza-orange/14 blur-3xl" />
        <div className="absolute -right-24 -bottom-28 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
      </div>

      <section className="mx-auto w-full max-w-xl">
        <Card className="relative items-center gap-0 overflow-hidden rounded-3xl border border-border/80 bg-card px-6 py-10 text-center shadow-xl shadow-pizza-charcoal/[0.06] ring-0 sm:px-10 sm:py-12">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pizza-orange via-pizza-cheese to-pizza-red/60"
          />

          <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/12 text-[#b45309] ring-1 ring-pizza-orange/30">
            <XCircle className="size-8" aria-hidden />
          </span>

          <p className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
            {isPremium ? (
              <Crown className="size-3.5 text-pizza-orange" aria-hidden />
            ) : (
              <Sparkles className="size-3.5 text-pizza-orange" aria-hidden />
            )}
            Current Plan: {isPremium ? "Premium" : "Free"}
          </p>

          <h1 className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Checkout Cancelled
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            No payment was taken and your subscription plan has not changed.
            Whenever you&apos;re ready to unlock unlimited items, a Premium
            badge, and featured menu placement, you can try again.
          </p>

          <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Button asChild className={primaryActionClass}>
              <Link href={routes.vendorSubscription}>
                <Crown className="size-4" aria-hidden />
                {isPremium ? "View Subscription" : "Try Upgrading Again"}
              </Link>
            </Button>
            <Button asChild variant="outline" className={secondaryActionClass}>
              <Link href={routes.vendorDashboard}>
                <ArrowLeft className="size-4" aria-hidden />
                Back to Vendor Dashboard
              </Link>
            </Button>
          </div>
        </Card>
      </section>
    </main>
  );
}
