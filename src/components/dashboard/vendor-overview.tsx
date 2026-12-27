"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BadgeCheck,
  ChartColumn,
  CheckCircle2,
  Clock,
  Crown,
  RefreshCw,
  Sparkles,
  Store,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  getActiveMenuItemCount,
  normalizeSubscriptionPlan,
  normalizeVendorMenuItems,
} from "@/lib/vendor";
import {
  getOrderChartData,
  getOrderStatusCounts,
  normalizeVendorOrders,
  type OrderChartDatum,
} from "@/lib/orders";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { getDisplayName } from "@/types/auth";
import type { VendorOrder } from "@/types/order";
import type {
  SubscriptionPlanKey,
  VendorMenuItemSummary,
} from "@/types/vendor";

type LoadStatus = "loading" | "success" | "error";

interface VendorOverviewData {
  menuItems: VendorMenuItemSummary[];
  orders: VendorOrder[];
}

interface OverviewStat {
  key: string;
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  toneClass: string;
  barClass: string;
}

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const chartTooltipStyle = {
  borderRadius: "0.9rem",
  border: "1px solid #f0dfcf",
  background: "#ffffff",
  boxShadow: "0 12px 30px rgba(31, 41, 55, 0.10)",
  fontSize: "0.75rem",
  fontWeight: 600,
  padding: "0.5rem 0.75rem",
};

function OrderBarTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: OrderChartDatum }>;
}) {
  if (!active || !payload?.length) return null;

  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div style={chartTooltipStyle}>
      <p className="flex items-center gap-1.5 font-bold text-pizza-charcoal">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{ backgroundColor: datum.color }}
        />
        {datum.name}
      </p>
      <p className="mt-0.5 font-semibold text-muted-foreground">
        {datum.value} {datum.value === 1 ? "order" : "orders"}
      </p>
    </div>
  );
}

export function VendorOverview() {
  const { user } = useAuth();
  const [data, setData] = useState<VendorOverviewData | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOverview() {
      try {
        const [menuPayload, ordersPayload] = await Promise.all([
          api.get<unknown>("/api/vendor/menu", {
            signal: controller.signal,
          }),
          api.get<unknown>("/api/orders/vendor", {
            signal: controller.signal,
          }),
        ]);
        if (!active) return;

        setData({
          menuItems: normalizeVendorMenuItems(menuPayload),
          orders: normalizeVendorOrders(ordersPayload),
        });
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadOverview();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const displayName = user ? getDisplayName(user) : "";
  const firstName = displayName.split(/\s+/)[0] || "";
  const kitchenName =
    user?.businessName?.trim() || displayName || "your kitchen";
  const greeting = firstName ? `Welcome back, ${firstName}.` : "Welcome back.";

  const plan = normalizeSubscriptionPlan(user?.subscriptionPlan);
  const menuItems = data?.menuItems ?? [];
  const orders = data?.orders ?? [];
  const counts = getOrderStatusCounts(orders);
  const chartData = getOrderChartData(orders);
  const totalItems = menuItems.length;
  const activeItems = getActiveMenuItemCount(menuItems);

  const stats: OverviewStat[] = [
    {
      key: "total-menu-items",
      label: "Total Menu Items",
      value: totalItems,
      hint: "Across your whole menu",
      icon: UtensilsCrossed,
      toneClass: "bg-pizza-red/10 text-pizza-red ring-pizza-red/20",
      barClass: "bg-pizza-red",
    },
    {
      key: "active-items",
      label: "Active Items",
      value: activeItems,
      hint: "Approved and live on the menu",
      icon: BadgeCheck,
      toneClass: "bg-amber-400/15 text-amber-700 ring-amber-400/30",
      barClass: "bg-amber-400",
    },
    {
      key: "pending-orders",
      label: "Pending Orders",
      value: counts.pending,
      hint: "Awaiting your review",
      icon: Clock,
      toneClass:
        "bg-pizza-orange/12 text-pizza-orange ring-pizza-orange/25",
      barClass: "bg-pizza-orange",
    },
    {
      key: "accepted-orders",
      label: "Accepted Orders",
      value: counts.accepted,
      hint: "Confirmed by your kitchen",
      icon: CheckCircle2,
      toneClass: "bg-pizza-basil/12 text-pizza-basil ring-pizza-basil/25",
      barClass: "bg-pizza-basil",
    },
  ];

  const chartSummary = chartData
    .map((datum) => `${datum.name}: ${datum.value}`)
    .join(", ");

  return (
    <div>
      {/* Page heading */}
      <header className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
          <Store className="size-3.5 text-pizza-orange" aria-hidden />
          Vendor Dashboard
        </p>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
          Overview
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {`${greeting} Here's how ${kitchenName} is performing across your menu and orders.`}
        </p>
      </header>

      {status === "loading" ? (
        <VendorOverviewSkeleton />
      ) : status === "error" ? (
        <VendorOverviewError onRetry={retry} />
      ) : (
        <>
          {/* Stat cards */}
          <section
            aria-label="Vendor statistics"
            className="mt-8 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-5"
          >
            {stats.map((stat) => (
              <VendorStatCard key={stat.key} stat={stat} />
            ))}
            <SubscriptionPlanCard plan={plan} />
          </section>

          {/* Order status chart */}
          <section
            aria-labelledby="vendor-order-chart-heading"
            className="mt-6 rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6"
          >
            <div className="grid gap-6 xl:grid-cols-12 xl:items-center">
              <div className="min-w-0 xl:col-span-5">
                <p className="text-[0.6875rem] font-bold tracking-[0.18em] text-pizza-orange uppercase">
                  Order Analytics
                </p>
                <h2
                  id="vendor-order-chart-heading"
                  className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal"
                >
                  Orders by Status
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  A clear snapshot of where every order from{" "}
                  {kitchenName} currently stands.
                </p>

                {orders.length > 0 ? (
                  <ul
                    aria-label="Order status breakdown"
                    className="mt-5 space-y-2"
                  >
                    {chartData.map((datum) => {
                      const percentage = orders.length
                        ? Math.round((datum.value / orders.length) * 100)
                        : 0;

                      return (
                        <li
                          key={datum.status}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/60 px-3.5 py-2.5"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: datum.color }}
                            />
                            <span className="truncate text-sm font-semibold text-pizza-charcoal">
                              {datum.name}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2 text-sm">
                            <span className="font-heading font-extrabold text-pizza-charcoal">
                              {datum.value}
                            </span>
                            <span className="w-10 text-right text-xs font-medium text-muted-foreground">
                              {percentage}%
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </div>

              <div className="min-w-0 xl:col-span-7">
                {orders.length === 0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-8 text-center">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                      <ChartColumn className="size-7" aria-hidden />
                    </span>
                    <h3 className="mt-4 font-heading text-lg font-bold text-pizza-charcoal">
                      No orders to chart yet
                    </h3>
                    <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                      Once customers order from {kitchenName}, each status count
                      will appear here so you can track demand at a glance.
                    </p>
                  </div>
                ) : (
                  <div
                    role="img"
                    aria-label={`Bar chart of orders by status — ${chartSummary}`}
                    className="h-72 w-full"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        layout="vertical"
                        margin={{ top: 4, right: 32, bottom: 4, left: 0 }}
                        barCategoryGap="28%"
                      >
                        <CartesianGrid
                          horizontal={false}
                          stroke="#f3e3d3"
                          strokeDasharray="4 4"
                        />
                        <XAxis
                          type="number"
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: "#8a7c70", fontSize: 11 }}
                          domain={[
                            0,
                            (dataMax: number) => Math.max(1, dataMax),
                          ]}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          width={80}
                          tickLine={false}
                          axisLine={false}
                          tick={{
                            fill: "#1f2937",
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        />
                        <Tooltip
                          cursor={{ fill: "rgba(245, 124, 0, 0.06)" }}
                          content={<OrderBarTooltip />}
                        />
                        <Bar
                          dataKey="value"
                          barSize={24}
                          radius={[0, 8, 8, 0]}
                          isAnimationActive={false}
                          label={{
                            position: "right",
                            fill: "#1f2937",
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {chartData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {orders.length > 0 ? (
              <div className="mt-6 flex flex-col gap-2 rounded-2xl border border-border/70 bg-background/60 px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-muted-foreground">
                  {counts.pending > 0 ? (
                    <>
                      <span className="font-semibold text-pizza-charcoal">
                        {counts.pending}{" "}
                        {counts.pending === 1 ? "order" : "orders"}
                      </span>{" "}
                      {counts.pending === 1 ? "is" : "are"} waiting for your
                      review.
                    </>
                  ) : (
                    "No pending orders — you're all caught up."
                  )}
                </p>
                <p className="shrink-0 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                  {counts.total} {counts.total === 1 ? "order" : "orders"} total
                </p>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}

function VendorStatCard({ stat }: { stat: OverviewStat }) {
  const Icon = stat.icon;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md xl:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 pt-1 text-[0.6875rem] leading-4 font-bold tracking-[0.1em] break-words text-muted-foreground uppercase">
          {stat.label}
        </p>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-2xl ring-1",
            stat.toneClass
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal">
        {stat.value}
      </p>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {stat.hint}
      </p>
      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-0 h-1 opacity-80",
          stat.barClass
        )}
      />
    </article>
  );
}

function SubscriptionPlanCard({ plan }: { plan: SubscriptionPlanKey }) {
  const isPremium = plan === "premium";
  const Icon = isPremium ? Crown : Sparkles;

  return (
    <article
      aria-label="Current subscription plan"
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-3xl border p-4 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md sm:col-span-2 xl:col-span-1 xl:p-5",
        isPremium
          ? "border-pizza-orange/35 bg-gradient-to-br from-card via-card to-pizza-orange/10"
          : "border-border/80 bg-card"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 pt-1 text-[0.6875rem] leading-4 font-bold tracking-[0.1em] break-words text-muted-foreground uppercase">
          Current Plan
        </p>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-2xl ring-1",
            isPremium
              ? "bg-gradient-to-br from-pizza-orange/20 to-pizza-cheese/30 text-pizza-orange ring-pizza-orange/30"
              : "bg-muted text-muted-foreground ring-border"
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          data-plan={plan}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-heading text-sm font-extrabold tracking-tight",
            isPremium
              ? "border-pizza-orange/40 bg-pizza-orange/15 text-[#b45309] shadow-sm shadow-pizza-orange/10"
              : "border-border bg-muted text-pizza-charcoal"
          )}
        >
          {isPremium ? (
            <Crown className="size-3.5" aria-hidden />
          ) : (
            <Sparkles className="size-3.5 text-pizza-orange" aria-hidden />
          )}
          {isPremium ? "Premium" : "Free"}
        </span>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isPremium
            ? "Unlimited menu items included"
            : "Up to 3 menu items included"}
        </p>
      </div>

      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-0 h-1 opacity-80",
          isPremium
            ? "bg-gradient-to-r from-pizza-orange to-pizza-cheese"
            : "bg-border"
        )}
      />
    </article>
  );
}

function VendorOverviewSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className="mt-8 space-y-6">
      <span className="sr-only">Loading your vendor overview…</span>

      <div
        aria-hidden
        className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className={cn(
              "h-36 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none",
              index === 4 && "sm:col-span-2 xl:col-span-1"
            )}
          />
        ))}
      </div>

      <div
        aria-hidden
        className="grid gap-6 rounded-3xl border border-border/70 bg-card p-5 sm:p-6 xl:grid-cols-12 xl:items-center"
      >
        <div className="space-y-3 xl:col-span-5">
          <div className="h-3 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="h-7 w-52 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="space-y-2 pt-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-11 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>
        <div className="flex h-72 flex-col justify-center gap-5 rounded-2xl border border-border/60 bg-muted/20 p-6 xl:col-span-7">
          {[78, 62, 48, 36, 24].map((width, index) => (
            <div key={index} className="flex items-center gap-3">
              <div className="h-3 w-16 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div
                className="h-5 animate-pulse rounded-r-lg bg-muted motion-reduce:animate-none"
                style={{ width: `${width}%` }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function VendorOverviewError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load your vendor overview
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        We couldn&apos;t reach your menu and order data right now. Check your
        connection and try again in a moment.
      </p>
      <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button type="button" onClick={onRetry} className={primaryActionClass}>
          <RefreshCw className="size-4" aria-hidden />
          Try Again
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.menu}>Browse Menu</Link>
        </Button>
      </div>
    </section>
  );
}
