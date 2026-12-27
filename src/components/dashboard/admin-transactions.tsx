"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Crown,
  Receipt,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  formatAdminDate,
  formatTransactionAmount,
  normalizeAdminTransactions,
} from "@/lib/admin";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { AdminTransaction } from "@/types/admin";

type LoadStatus = "loading" | "success" | "error";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

function getPaymentStatusBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized === "paid" || normalized === "succeeded" || normalized === "complete" || normalized === "completed") {
    return "border-pizza-basil/30 bg-pizza-basil/10 text-[#276749]";
  }
  if (normalized === "pending" || normalized === "processing" || normalized === "unpaid") {
    return "border-pizza-orange/30 bg-pizza-orange/10 text-[#b45309]";
  }
  if (normalized === "failed" || normalized === "refunded" || normalized === "cancelled" || normalized === "canceled") {
    return "border-destructive/25 bg-destructive/10 text-destructive";
  }
  return "border-border bg-muted text-muted-foreground";
}

function formatPaymentStatusLabel(status: string): string {
  if (!status) return "Unknown";
  return status
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function AdminTransactions() {
  const [transactions, setTransactions] = useState<AdminTransaction[] | null>(
    null
  );
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadTransactions() {
      try {
        const payload = await api.get<unknown>("/api/admin/transactions", {
          signal: controller.signal,
        });
        if (!active) return;

        setTransactions(normalizeAdminTransactions(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadTransactions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const safeRows = transactions ?? [];

  return (
    <div>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <ShieldCheck className="size-3.5 text-pizza-orange" aria-hidden />
            Admin Dashboard · Read-Only
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Transactions
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Read-only ledger of vendor subscription payments processed through
            Stripe Checkout.
          </p>
        </div>

        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.adminDashboard}>Overview</Link>
        </Button>
      </header>

      {status === "loading" ? (
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="mt-8 space-y-4"
        >
          <span className="sr-only">Loading transactions…</span>
          <div
            aria-hidden
            className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
          />
        </div>
      ) : status === "error" ? (
        <section
          role="alert"
          className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center"
        >
          <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
            <AlertCircle className="size-8" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
            We couldn&apos;t load transactions
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            Check your connection and try again in a moment.
          </p>
          <Button
            type="button"
            onClick={retry}
            className={cn(primaryActionClass, "mt-6")}
          >
            <RefreshCw className="size-4" aria-hidden />
            Try Again
          </Button>
        </section>
      ) : safeRows.length === 0 ? (
        <section
          role="status"
          className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center"
        >
          <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
            <Receipt className="size-8" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
            No transactions yet
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Completed vendor subscription payments from Stripe will appear in
            this read-only ledger.
          </p>
        </section>
      ) : (
        <>
          <p className="mt-7 text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeRows.length}
            </strong>{" "}
            {safeRows.length === 1 ? "transaction" : "transactions"}
          </p>

          {/* Desktop read-only table */}
          <div className="mt-4 hidden overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/[0.04] md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border/80 bg-muted/40 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    <th scope="col" className="py-3.5 pr-4 pl-5">
                      Vendor
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Plan
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Amount
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Currency
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="py-3.5 pr-5 pl-4 text-right">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {safeRows.map((row) => (
                    <tr
                      key={row.id}
                      className="transition-colors hover:bg-muted/20"
                    >
                      <td className="py-3.5 pr-4 pl-5 align-middle">
                        <p className="font-heading text-sm font-extrabold text-pizza-charcoal">
                          {row.vendorName}
                        </p>
                        {row.vendorEmail ? (
                          <p className="text-xs text-muted-foreground">
                            {row.vendorEmail}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 rounded-full border border-pizza-orange/35 bg-pizza-orange/12 px-2.5 py-0.5 text-xs font-bold text-[#b45309]">
                          <Crown className="size-3" aria-hidden />
                          {row.plan}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-middle font-heading text-sm font-extrabold whitespace-nowrap text-pizza-charcoal tabular-nums">
                        {formatTransactionAmount(row.amount, row.currency)}
                      </td>
                      <td className="px-4 py-3.5 align-middle text-xs font-semibold whitespace-nowrap text-muted-foreground">
                        {row.currency}
                      </td>
                      <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold",
                            getPaymentStatusBadgeClass(row.paymentStatus)
                          )}
                        >
                          {formatPaymentStatusLabel(row.paymentStatus)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-5 pl-4 text-right align-middle text-xs whitespace-nowrap text-muted-foreground">
                        {formatAdminDate(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile read-only cards */}
          <section
            aria-label="Transactions list"
            className="mt-4 space-y-3 md:hidden"
          >
            {safeRows.map((row) => (
              <article
                key={row.id}
                className="rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate font-heading text-base font-extrabold text-pizza-charcoal">
                      {row.vendorName}
                    </h2>
                    {row.vendorEmail ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {row.vendorEmail}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold",
                      getPaymentStatusBadgeClass(row.paymentStatus)
                    )}
                  >
                    {formatPaymentStatusLabel(row.paymentStatus)}
                  </span>
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-xs">
                  <div>
                    <dt className="text-muted-foreground">Plan</dt>
                    <dd className="mt-0.5 font-bold text-[#b45309]">
                      {row.plan}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Amount</dt>
                    <dd className="mt-0.5 font-heading text-sm font-extrabold text-pizza-charcoal tabular-nums">
                      {formatTransactionAmount(row.amount, row.currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Currency</dt>
                    <dd className="mt-0.5 font-semibold text-pizza-charcoal">
                      {row.currency}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Date</dt>
                    <dd className="mt-0.5 font-medium text-pizza-charcoal">
                      {formatAdminDate(row.createdAt)}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </section>
        </>
      )}
    </div>
  );
}
