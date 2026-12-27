"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChartPie,
  ClipboardList,
  Clock,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getDisplayName } from "@/types/auth";
import {
  formatDeliveryDate,
  getOrderChartData,
  getOrderStatusCounts,
  normalizeCustomerOrders,
} from "@/lib/orders";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { CustomerOrder } from "@/types/order";

type LoadStatus = "loading" | "success" | "error";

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

export function CustomerOverview() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOrders() {
      try {
        const payload = await api.get<unknown>("/api/orders/customer", {
          signal: controller.signal,
        });
        if (!active) return;

        setOrders(normalizeCustomerOrders(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadOrders();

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
  const greeting = firstName ? `Welcome back, ${firstName}.` : "Welcome back.";

  const safeOrders = orders ?? [];
  const counts = getOrderStatusCounts(safeOrders);
  const chartData = getOrderChartData(safeOrders);
  const latestOrder = safeOrders[0] ?? null;

  const stats: OverviewStat[] = [
    {
      key: "total",
      label: "Total Orders",
      value: counts.total,
      hint: "All orders placed",
      icon: ShoppingBag,
      toneClass: "bg-pizza-red/10 text-pizza-red ring-pizza-red/20",
      barClass: "bg-pizza-red",
    },
    {
      key: "pending",
      label: "Pending",
      value: counts.pending,
      hint: "Awaiting vendor review",
      icon: Clock,
      toneClass:
        "bg-pizza-orange/12 text-pizza-orange ring-pizza-orange/25",
      barClass: "bg-pizza-orange",
    },
    {
      key: "accepted",
      label: "Accepted",
      value: counts.accepted,
      hint: "Confirmed by the kitchen",
      icon: CheckCircle2,
      toneClass: "bg-pizza-basil/12 text-pizza-basil ring-pizza-basil/25",
      barClass: "bg-pizza-basil",
    },
    {
      key: "rejected",
      label: "Rejected",
      value: counts.rejected,
      hint: "Declined by the vendor",
      icon: XCircle,
      toneClass: "bg-destructive/10 text-destructive ring-destructive/20",
      barClass: "bg-destructive",
    },
  ];

  return (
    <div>
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <ShoppingBag className="size-3.5 text-pizza-orange" aria-hidden />
            Customer Dashboard
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Overview
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {`${greeting} Here's a quick snapshot of your orders with PizzaHub.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.customerOrders}>
              <ClipboardList
                className="size-4 text-pizza-orange"
                aria-hidden
              />
              View All Orders
            </Link>
          </Button>
          <Button asChild className={primaryActionClass}>
            <Link href={routes.menu}>
              <UtensilsCrossed className="size-4" aria-hidden />
              Browse Menu
            </Link>
          </Button>
        </div>
      </header>

      {status === "loading" ? (
        <OverviewLoadingSkeleton />
      ) : status === "error" ? (
        <OverviewError onRetry={retry} />
      ) : (
        <>
          {/* Stat cards */}
          <section
            aria-label="Order statistics"
            className="mt-8 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <article
                  key={stat.key}
                  className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        {stat.label}
                      </p>
                      <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal">
                        {stat.value}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-2xl ring-1",
                        stat.toneClass
                      )}
                    >
                      <Icon className="size-5.5" aria-hidden />
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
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
            })}
          </section>

          {/* Status chart */}
          <section
            aria-labelledby="order-status-chart-heading"
            className="mt-6 rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6"
          >
            <div className="grid gap-6 xl:grid-cols-12 xl:items-center">
              <div className="xl:col-span-5">
                <p className="text-[0.6875rem] font-bold tracking-[0.18em] text-pizza-orange uppercase">
                  Order Analytics
                </p>
                <h2
                  id="order-status-chart-heading"
                  className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal"
                >
                  Orders by Status
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  A quick breakdown of where all your orders stand right now.
                </p>

                {safeOrders.length > 0 ? (
                  <ul
                    aria-label="Order status breakdown"
                    className="mt-5 space-y-2"
                  >
                    {chartData.map((datum) => {
                      const percentage = safeOrders.length
                        ? Math.round((datum.value / safeOrders.length) * 100)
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
                {safeOrders.length === 0 ? (
                  <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-muted/30 px-6 py-8 text-center">
                    <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                      <ChartPie className="size-7" aria-hidden />
                    </span>
                    <h3 className="mt-4 font-heading text-lg font-bold text-pizza-charcoal">
                      No orders to chart yet
                    </h3>
                    <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                      Once you place your first order, its status will show up
                      here so you can track it at a glance.
                    </p>
                    <Button asChild className={`${primaryActionClass} mt-5`}>
                      <Link href={routes.menu}>
                        <UtensilsCrossed className="size-4" aria-hidden />
                        Browse Menu
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <div className="relative mx-auto h-64 w-full max-w-md">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius="62%"
                          outerRadius="88%"
                          paddingAngle={3}
                          stroke="#ffffff"
                          strokeWidth={3}
                          isAnimationActive={false}
                        >
                          {chartData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          cursor={false}
                          contentStyle={chartTooltipStyle}
                          itemStyle={{ color: "#1f2937", padding: 0 }}
                          labelStyle={{ display: "none" }}
                          formatter={(value, name) => {
                            const count = Number(value);
                            return [
                              `${count} ${count === 1 ? "order" : "orders"}`,
                              name,
                            ];
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
                    >
                      <span className="font-heading text-3xl leading-none font-extrabold tracking-tight text-pizza-charcoal">
                        {safeOrders.length}
                      </span>
                      <span className="mt-1 max-w-24 text-center text-[0.625rem] leading-tight font-bold tracking-[0.12em] text-muted-foreground uppercase">
                        Total orders
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {latestOrder ? (
              <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-border/70 bg-background/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="min-w-0 text-sm text-muted-foreground">
                  Latest order:{" "}
                  <span className="font-semibold text-pizza-charcoal">
                    {latestOrder.itemName}
                  </span>{" "}
                  <span className="text-muted-foreground">
                    · delivery {formatDeliveryDate(latestOrder.deliveryDate)}
                  </span>
                </p>
                <Link
                  href={routes.customerOrders}
                  className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full text-sm font-semibold text-pizza-red transition-colors hover:text-pizza-red-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                >
                  Manage orders
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            ) : null}
          </section>
        </>
      )}
    </div>
  );
}

function OverviewLoadingSkeleton() {
  return (
    <div role="status" aria-live="polite" className="mt-8 space-y-6">
      <span className="sr-only">Loading your order overview…</span>

      <div
        aria-hidden
        className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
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
        <div className="flex items-center justify-center xl:col-span-7">
          <div className="size-56 animate-pulse rounded-full border-[28px] border-muted motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}

function OverviewError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load your order overview
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Our kitchen connection had a hiccup. Check your connection and try
        again in a moment.
      </p>
      <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button
          type="button"
          onClick={onRetry}
          className={primaryActionClass}
        >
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
