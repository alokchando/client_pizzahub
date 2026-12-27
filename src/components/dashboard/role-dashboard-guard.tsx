"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, LayoutDashboard, ShieldAlert } from "lucide-react";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { getDashboardHref, roleLabels } from "@/lib/navigation";
import { normalizeUserRole } from "@/types/auth";

type GuardedDashboardRole = "customer" | "vendor" | "admin";

const GUARD_COPY: Record<
  GuardedDashboardRole,
  { areaLabel: string; title: string; detail: string }
> = {
  customer: {
    areaLabel: "Customer area",
    title: "This dashboard is for customers",
    detail:
      "Customer order history and overview stats are only available to customer accounts.",
  },
  vendor: {
    areaLabel: "Vendor area",
    title: "This dashboard is for vendors",
    detail:
      "Menu performance, order stats and subscription details are only available to vendor accounts.",
  },
  admin: {
    areaLabel: "Admin area",
    title: "This dashboard is for admins",
    detail:
      "Platform statistics, user moderation, menu review and transaction records are only available to admin accounts.",
  },
};

/**
 * Keeps a role-specific dashboard area inside the shared dashboard shell while
 * showing other roles a clear message instead of failing API calls.
 */
export function RoleDashboardGuard({
  allowedRole,
  children,
}: {
  allowedRole: GuardedDashboardRole;
  children: ReactNode;
}) {
  const { user } = useAuth();

  if (!user) return null;

  const role = normalizeUserRole(user.role);
  if (role === allowedRole) return <>{children}</>;

  const copy = GUARD_COPY[allowedRole];

  return (
    <section
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center rounded-[2rem] border border-border/80 bg-card px-6 py-12 text-center shadow-xl shadow-pizza-charcoal/[0.07] sm:px-10"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <ShieldAlert className="size-8" aria-hidden />
      </span>
      <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3.5 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
        {copy.areaLabel}
      </p>
      <h1 className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-balance text-pizza-charcoal sm:text-3xl">
        {copy.title}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        You&apos;re signed in with the {roleLabels[role]} role. {copy.detail}
      </p>
      <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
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
          className="h-12 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary"
        >
          <Link href="/">
            <ArrowLeft className="size-4.5 text-pizza-orange" aria-hidden />
            Back to Home
          </Link>
        </Button>
      </div>
    </section>
  );
}
