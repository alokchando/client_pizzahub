"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ChartColumn,
  Clock,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Store,
  UserRound,
  Users,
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

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { normalizeAdminStats } from "@/lib/admin";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { AdminStats } from "@/types/admin";

type LoadStatus = "loading" | "success" | "error";

interface StatCardConfig {
  key: string;
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  toneClass: string;
  barClass: string;
}

interface OverviewChartDatum {
  key: string;
  name: string;
  value: number;
  color: string;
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

function AdminChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: OverviewChartDatum }>;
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
      <p className="mt-0.5 font-semibold text-muted-foreground tabular-nums">
        {datum.value.toLocaleString()}
      </p>
    </div>
  );
}

export function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadStats() {
      try {
        const payload = await api.get<unknown>("/api/admin/stats", {
          signal: controller.signal,
        });
        if (!active) return;

        setStats(normalizeAdminStats(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadStats();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const cards: StatCardConfig[] = stats
    ? [
        {
          key: "total-users",
          label: "Total Users",
          value: stats.totalUsers,
          hint: "All registered accounts",
          icon: Users,
          toneClass: "bg-pizza-red/10 text-pizza-red ring-pizza-red/20",
          barClass: "bg-pizza-red",
        },
        {
          key: "vendors",
          label: "Vendors",
          value: stats.totalVendors,
          hint: "Partner kitchens",
          icon: Store,
          toneClass: "bg-pizza-basil/12 text-pizza-basil ring-pizza-basil/25",
          barClass: "bg-pizza-basil",
        },
        {
          key: "customers",
          label: "Customers",
          value: stats.totalCustomers,
          hint: "Active pizza lovers",
          icon: UserRound,
          toneClass:
            "bg-pizza-orange/12 text-pizza-orange ring-pizza-orange/25",
          barClass: "bg-pizza-orange",
        },
        {
          key: "menu-items",
          label: "Menu Items",
          value: stats.totalMenuItems,
          hint: "Total dishes submitted",
          icon: UtensilsCrossed,
          toneClass: "bg-amber-400/15 text-amber-700 ring-amber-400/30",
          barClass: "bg-amber-400",
        },
        {
          key: "pending-items",
          label: "Pending Menu Items",
          value: stats.pendingMenuItems,
          hint: "Awaiting moderation",
          icon: Clock,
          toneClass: "bg-pizza-orange/15 text-[#b45309] ring-pizza-orange/30",
          barClass: "bg-pizza-orange",
        },
        {
          key: "transactions",
          label: "Total Transactions",
          value: stats.totalTransactions,
          hint: "Vendor subscription payments",
          icon: Receipt,
          toneClass: "bg-pizza-crust/12 text-pizza-crust ring-pizza-crust/25",
          barClass: "bg-pizza-crust",
        },
      ]
    : [];

  const chartData: OverviewChartDatum[] = stats
    ? [
        { key: "users", name: "Users", value: stats.totalUsers, color: "#d32f2f" },
        { key: "vendors", name: "Vendors", value: stats.totalVendors, color: "#2f855a" },
        { key: "customers", name: "Customers", value: stats.totalCustomers, color: "#f57c00" },
        { key: "items", name: "Menu Items", value: stats.totalMenuItems, color: "#e0a800" },
        { key: "pending", name: "Pending", value: stats.pendingMenuItems, color: "#b45309" },
        { key: "txns", name: "Transactions", value: stats.totalTransactions, color: "#8b5a2b" },
      ]
    : [];

  const chartSummary = chartData
    .map((datum) => `${datum.name}: ${datum.value}`)
    .join(", ");

  return (
    <div>
      {/* Page heading */}
      <header className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
          <ShieldCheck className="size-3.5 text-pizza-orange" aria-hidden />
          Admin Dashboard
        </p>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
          Platform Overview
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Monitor PizzaHub users, vendor kitchens, pending menu approvals, and
          subscription transactions in one place.
        </p>
      </header>

      {status === "loading" ? (
        <AdminOverviewSkeleton />
      ) : status === "error" || !stats ? (
        <AdminOverviewError onRetry={retry} />
      ) : (
        <>
          {/* Stat cards */}
          <section
            aria-label="Platform statistics"
            className="mt-8 grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            {cards.map((card) => (
              <AdminStatCard key={card.key} stat={card} />
            ))}
          </section>

          {/* Overview chart */}
          <section
            aria-labelledby="admin-overview-chart-heading"
            className="mt-6 rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[0.6875rem] font-bold tracking-[0.18em] text-pizza-orange uppercase">
                  Analytics
                </p>
                <h2
                  id="admin-overview-chart-heading"
                  className="mt-1 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal"
                >
                  Platform Snapshot
                </h2>
              </div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <ChartColumn className="size-4 text-pizza-orange" aria-hidden />
                Live counts from PizzaHub API
              </p>
            </div>

            <div
              role="img"
              aria-label={`Bar chart of platform statistics — ${chartSummary}`}
              className="mt-6 h-72 w-full"
            >
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 12, right: 16, bottom: 4, left: 0 }}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="#f3e3d3"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#1f2937", fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    width={40}
                    tick={{ fill: "#8a7c70", fontSize: 11 }}
                    domain={[0, (dataMax: number) => Math.max(1, dataMax)]}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(245, 124, 0, 0.06)" }}
                    content={<AdminChartTooltip />}
                  />
                  <Bar
                    dataKey="value"
                    radius={[10, 10, 0, 0]}
                    maxBarSize={56}
                    isAnimationActive={false}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.key} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Quick links */}
          <section
            aria-label="Admin quick actions"
            className="mt-6 grid gap-4 md:grid-cols-3"
          >
            {[
              {
                href: routes.adminUsers,
                icon: Users,
                title: "Manage Users",
                description: "Search users, filter by role, and block or unblock accounts.",
                badge: `${stats.totalUsers} users`,
              },
              {
                href: routes.adminMenu,
                icon: UtensilsCrossed,
                title: "Manage Menu",
                description: "Review pending dishes and approve, reject, deactivate, or delete items.",
                badge:
                  stats.pendingMenuItems > 0
                    ? `${stats.pendingMenuItems} pending`
                    : `${stats.totalMenuItems} items`,
              },
              {
                href: routes.adminTransactions,
                icon: Receipt,
                title: "Transactions",
                description: "View read-only vendor subscription payment records.",
                badge: `${stats.totalTransactions} records`,
              },
            ].map(({ href, icon: Icon, title, description, badge }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] transition-all hover:-translate-y-0.5 hover:border-pizza-orange/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-pizza-orange/12 text-pizza-orange ring-1 ring-pizza-orange/25">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[0.6875rem] font-bold text-muted-foreground tabular-nums">
                    {badge}
                  </span>
                </div>
                <h3 className="mt-4 font-heading text-lg font-extrabold text-pizza-charcoal">
                  {title}
                </h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-muted-foreground">
                  {description}
                </p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-pizza-red transition-transform group-hover:translate-x-0.5">
                  Open
                  <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </Link>
            ))}
          </section>
        </>
      )}
    </div>
  );
}

function AdminStatCard({ stat }: { stat: StatCardConfig }) {
  const Icon = stat.icon;

  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 pt-1 text-[0.6875rem] leading-4 font-bold tracking-[0.1em] text-muted-foreground uppercase">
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
      <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal tabular-nums">
        {stat.value.toLocaleString()}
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

function AdminOverviewSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-8 space-y-6"
    >
      <span className="sr-only">Loading admin overview…</span>
      <div
        aria-hidden
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-32 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
          />
        ))}
      </div>
      <div
        aria-hidden
        className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />
    </div>
  );
}

function AdminOverviewError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load admin statistics
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Check your connection and try again in a moment.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button type="button" onClick={onRetry} className={primaryActionClass}>
          <RefreshCw className="size-4" aria-hidden />
          Try Again
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.adminUsers}>Manage Users</Link>
        </Button>
      </div>
    </section>
  );
}
