"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Mail,
  MapPin,
  MessageSquareText,
  Pizza,
  RefreshCw,
  Search,
  Store,
  UserRound,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/dashboard/order-status-badge";
import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { formatMenuPrice } from "@/lib/menu";
import { routes } from "@/lib/navigation";
import {
  formatDeliveryDate,
  formatOrderPlacedDate,
  getOrderStatusCounts,
  getShortOrderId,
  normalizeOrderStatus,
  normalizeVendorOrders,
} from "@/lib/orders";
import { cn } from "@/lib/utils";
import { getDisplayName, getInitials } from "@/types/auth";
import type { OrderStatus, VendorOrder } from "@/types/order";

type LoadStatus = "loading" | "success" | "error";
type Decision = "accepted" | "rejected";
type StatusFilter = "all" | "pending" | "accepted" | "rejected" | "cancelled";

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const STATUS_HINTS: Partial<Record<OrderStatus, string>> = {
  accepted: "You accepted this order",
  rejected: "You rejected this order",
  cancelled: "Cancelled by the customer",
  delivered: "Delivered",
  completed: "Completed",
};

export function VendorOrders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<VendorOrder[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingById, setUpdatingById] = useState<
    Record<string, Decision | undefined>
  >({});

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOrders() {
      try {
        const payload = await api.get<unknown>("/api/orders/vendor", {
          signal: controller.signal,
        });
        if (!active) return;

        setOrders(normalizeVendorOrders(payload));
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

  const handleDecision = useCallback(
    async (order: VendorOrder, decision: Decision) => {
      if (order.status !== "pending" || updatingById[order.id]) return;

      setUpdatingById((current) => ({ ...current, [order.id]: decision }));

      try {
        const payload = await api.patch<{
          message?: string;
          order?: { status?: unknown } | null;
        }>(`/api/orders/${encodeURIComponent(order.id)}/status`, {
          status: decision,
        });

        const returnedStatus = payload?.order?.status;
        const parsedStatus = normalizeOrderStatus(returnedStatus ?? decision);
        const nextStatus: OrderStatus =
          parsedStatus === "unknown" ? decision : parsedStatus;
        const nextRawStatus =
          typeof returnedStatus === "string" && returnedStatus.trim()
            ? returnedStatus.trim()
            : decision;

        setOrders((current) =>
          current
            ? current.map((entry) =>
                entry.id === order.id
                  ? { ...entry, status: nextStatus, rawStatus: nextRawStatus }
                  : entry
              )
            : current
        );

        toast.success(
          decision === "accepted" ? "Order accepted" : "Order rejected",
          {
            description: `${order.itemName} (${getShortOrderId(order.id)}) has been marked as ${decision}.`,
          }
        );
      } catch (error) {
        let message = `We couldn't ${decision === "accepted" ? "accept" : "reject"} this order right now. Please try again.`;

        if (error instanceof ApiError) {
          if (error.isUnauthorized) {
            message =
              "Your session has expired. Please sign in again to manage orders.";
          } else if (error.isForbidden) {
            message =
              error.message || "You don't have permission to update this order.";
          } else if (error.status === 404) {
            message = "This order no longer exists.";
          } else if (error.status === 400 || error.status === 409) {
            message =
              error.message ||
              "This order is no longer pending and can't be updated.";
          } else {
            message = error.message || message;
          }
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }

        toast.error(
          decision === "accepted"
            ? "Couldn't accept order"
            : "Couldn't reject order",
          { description: message }
        );
      } finally {
        setUpdatingById((current) => {
          const next = { ...current };
          delete next[order.id];
          return next;
        });
      }
    },
    [updatingById]
  );

  const safeOrders = useMemo(() => orders ?? [], [orders]);
  const counts = useMemo(() => getOrderStatusCounts(safeOrders), [safeOrders]);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return safeOrders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!query) return true;

      return (
        order.itemName.toLowerCase().includes(query) ||
        order.customerName.toLowerCase().includes(query) ||
        order.customerEmail.toLowerCase().includes(query) ||
        order.deliveryAddress.toLowerCase().includes(query) ||
        getShortOrderId(order.id).toLowerCase().includes(query)
      );
    });
  }, [safeOrders, searchQuery, statusFilter]);

  const hasActiveFilters = statusFilter !== "all" || searchQuery.trim() !== "";

  const clearFilters = useCallback(() => {
    setStatusFilter("all");
    setSearchQuery("");
  }, []);

  const displayName = user ? getDisplayName(user) : "";
  const kitchenName =
    user?.businessName?.trim() || displayName || "your kitchen";

  const filterTabs: Array<{
    key: StatusFilter;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "All", count: counts.total },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "accepted", label: "Accepted", count: counts.accepted },
    { key: "rejected", label: "Rejected", count: counts.rejected },
    { key: "cancelled", label: "Cancelled", count: counts.cancelled },
  ];

  return (
    <div>
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <Store className="size-3.5 text-pizza-orange" aria-hidden />
            Vendor Dashboard
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Incoming Orders
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Manage customer orders placed with {kitchenName}. Review delivery
            details and accept or reject pending requests.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.vendorDashboard}>Overview</Link>
          </Button>
          <Button asChild className={primaryActionClass}>
            <Link href={routes.vendorMyItems}>
              <UtensilsCrossed className="size-4" aria-hidden />
              My Menu Items
            </Link>
          </Button>
        </div>
      </header>

      {status === "loading" ? (
        <VendorOrdersSkeleton />
      ) : status === "error" ? (
        <VendorOrdersError onRetry={retry} />
      ) : safeOrders.length === 0 ? (
        <VendorOrdersEmptyState />
      ) : (
        <>
          {/* Filter + search toolbar */}
          <section
            aria-label="Filter incoming orders"
            className="mt-7 rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Filter orders by status"
                className="flex flex-wrap items-center gap-2"
              >
                {filterTabs.map((tab) => {
                  const selected = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setStatusFilter(tab.key)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60",
                        selected
                          ? "border-pizza-red bg-pizza-red text-white shadow-sm shadow-pizza-red/20"
                          : "border-border bg-background/60 text-muted-foreground hover:border-pizza-orange/40 hover:text-pizza-charcoal"
                      )}
                    >
                      {tab.label}
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[0.6875rem] leading-none tabular-nums",
                          selected
                            ? "bg-white/20 text-white"
                            : "bg-muted text-muted-foreground"
                        )}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full lg:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search customer, item, order #…"
                  aria-label="Search incoming orders"
                  className="h-10 rounded-xl border-input bg-background/70 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </div>
            </div>
          </section>

          <p className="mt-5 text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {filteredOrders.length}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeOrders.length}
            </strong>{" "}
            {safeOrders.length === 1 ? "order" : "orders"}
            {counts.pending > 0 ? (
              <>
                {" · "}
                <strong className="font-semibold text-pizza-charcoal">
                  {counts.pending}
                </strong>{" "}
                awaiting your response
              </>
            ) : null}
          </p>

          {filteredOrders.length === 0 ? (
            <section
              role="status"
              className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                <Search className="size-6" aria-hidden />
              </span>
              <h2 className="mt-4 font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal">
                No orders match your filters
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-muted-foreground">
                Try switching status tabs or clearing your search to view all{" "}
                {safeOrders.length} {safeOrders.length === 1 ? "order" : "orders"}.
              </p>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={clearFilters}
                  className={cn(secondaryActionClass, "mt-5")}
                >
                  Clear filters
                </Button>
              ) : null}
            </section>
          ) : (
            <section aria-label="Incoming orders" className="mt-4 space-y-4">
              {filteredOrders.map((order) => (
                <VendorOrderCard
                  key={order.id}
                  order={order}
                  pendingDecision={updatingById[order.id]}
                  onDecision={handleDecision}
                />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Order card                                  */
/* -------------------------------------------------------------------------- */

function VendorOrderCard({
  order,
  pendingDecision,
  onDecision,
}: {
  order: VendorOrder;
  pendingDecision?: Decision;
  onDecision: (order: VendorOrder, decision: Decision) => void;
}) {
  const isPending = order.status === "pending";
  const isUpdating = Boolean(pendingDecision);
  const placedDate = formatOrderPlacedDate(order.createdAt);
  const statusHint = STATUS_HINTS[order.status] ?? null;
  const headingId = `vendor-order-title-${order.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <VendorOrderImage order={order} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2
                id={headingId}
                className="font-heading text-lg leading-snug font-extrabold tracking-tight text-pizza-charcoal sm:text-xl"
              >
                {order.itemName}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                <span className="font-semibold tracking-wide">
                  Order {getShortOrderId(order.id)}
                </span>
                {placedDate ? (
                  <>
                    <span aria-hidden>·</span>
                    <span>Placed {placedDate}</span>
                  </>
                ) : null}
              </p>
            </div>
            <OrderStatusBadge
              status={order.status}
              rawStatus={order.rawStatus}
              className="shrink-0"
            />
          </div>

          <dl className="mt-4 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
            {/* Customer info */}
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <UserRound
                  className="size-3.5 shrink-0 text-pizza-orange"
                  aria-hidden
                />
                Customer
              </dt>
              <dd className="mt-1.5 flex min-w-0 items-center gap-2.5">
                <Avatar className="size-8 shrink-0 ring-2 ring-pizza-orange/20">
                  {order.customerImage ? (
                    <AvatarImage
                      src={order.customerImage}
                      alt={order.customerName}
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <AvatarFallback className="bg-pizza-orange/15 text-[0.6875rem] font-bold text-[#b45309]">
                    {getInitials(order.customerName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-pizza-charcoal">
                    {order.customerName}
                  </p>
                  {order.customerEmail ? (
                    <a
                      href={`mailto:${order.customerEmail}`}
                      className="inline-flex max-w-full items-center gap-1 text-xs font-medium text-pizza-red transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                    >
                      <Mail className="size-3 shrink-0" aria-hidden />
                      <span className="truncate">{order.customerEmail}</span>
                    </a>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Email unavailable
                    </p>
                  )}
                </div>
              </dd>
            </div>

            {/* Delivery date */}
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <CalendarDays
                  className="size-3.5 shrink-0 text-pizza-orange"
                  aria-hidden
                />
                Delivery Date
              </dt>
              <dd className="mt-1.5 font-semibold text-pizza-charcoal">
                <time dateTime={order.deliveryDate || undefined}>
                  {formatDeliveryDate(order.deliveryDate)}
                </time>
              </dd>
            </div>

            {/* Delivery address */}
            <div className="min-w-0 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <MapPin
                  className="size-3.5 shrink-0 text-pizza-orange"
                  aria-hidden
                />
                Delivery Address
              </dt>
              <dd className="mt-1 leading-relaxed break-words whitespace-pre-line text-pizza-charcoal">
                {order.deliveryAddress}
              </dd>
            </div>

            {/* Customer message */}
            {order.message ? (
              <div className="min-w-0 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <MessageSquareText
                    className="size-3.5 shrink-0 text-pizza-orange"
                    aria-hidden
                  />
                  Customer Message
                </dt>
                <dd className="mt-1 rounded-xl border border-border/70 bg-muted/40 px-3.5 py-2.5 leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                  {order.message}
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Footer */}
          <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              {order.itemPrice !== null ? (
                <>
                  <span className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    Item Price
                  </span>
                  <span className="font-heading text-lg font-extrabold text-pizza-charcoal tabular-nums">
                    {formatMenuPrice(order.itemPrice)}
                  </span>
                </>
              ) : null}
              {!isPending && statusHint ? (
                <span className="text-xs text-muted-foreground">
                  {order.itemPrice !== null ? "· " : ""}
                  {statusHint}
                </span>
              ) : isPending && order.itemPrice === null ? (
                <span className="text-xs font-medium text-muted-foreground">
                  Awaiting your response
                </span>
              ) : null}
            </div>

            {isPending ? (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  size="lg"
                  disabled={isUpdating}
                  onClick={() => void onDecision(order, "accepted")}
                  aria-label={`Accept order ${getShortOrderId(order.id)}`}
                  className="h-10 w-full rounded-full bg-pizza-basil px-5 text-sm font-semibold text-white shadow-sm shadow-pizza-basil/20 hover:bg-[#276749] focus-visible:ring-pizza-basil/40 sm:w-auto"
                >
                  {pendingDecision === "accepted" ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <CheckCircle2 className="size-4" aria-hidden />
                  )}
                  {pendingDecision === "accepted" ? "Accepting…" : "Accept"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  disabled={isUpdating}
                  onClick={() => void onDecision(order, "rejected")}
                  aria-label={`Reject order ${getShortOrderId(order.id)}`}
                  className="h-10 w-full rounded-full border-destructive/30 bg-card px-5 text-sm font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
                >
                  {pendingDecision === "rejected" ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  ) : (
                    <XCircle className="size-4" aria-hidden />
                  )}
                  {pendingDecision === "rejected" ? "Rejecting…" : "Reject"}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function VendorOrderImage({ order }: { order: VendorOrder }) {
  const [failed, setFailed] = useState(false);

  if (!order.itemImage || failed) {
    return (
      <div
        role="img"
        aria-label={`${order.itemName} — image unavailable`}
        className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-pizza-red/25 via-pizza-orange/20 to-pizza-cheese/25 sm:size-28"
      >
        <Pizza
          className="size-10 text-pizza-orange/60 sm:size-12"
          strokeWidth={1.25}
          aria-hidden
        />
      </div>
    );
  }

  return (
    <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-pizza-charcoal sm:size-28">
      <Image
        src={order.itemImage}
        alt={order.itemName}
        fill
        unoptimized
        sizes="112px"
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}

function VendorOrdersSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-7 space-y-4"
    >
      <span className="sr-only">Loading incoming orders…</span>

      <div
        aria-hidden
        className="h-16 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />

      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          aria-hidden
          className="rounded-3xl border border-border/70 bg-card p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="size-24 shrink-0 animate-pulse rounded-2xl bg-muted motion-reduce:animate-none sm:size-28" />
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className="h-5 w-48 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                  <div className="h-3 w-32 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="h-12 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
                <div className="h-12 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
                <div className="h-12 animate-pulse rounded-xl bg-muted motion-reduce:animate-none sm:col-span-2" />
              </div>
              <div className="h-10 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function VendorOrdersEmptyState() {
  return (
    <section
      role="status"
      className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <ClipboardList className="size-8" aria-hidden />
      </span>
      <h2 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        No incoming orders yet
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        When customers order dishes from your menu, their orders and delivery
        details will appear here for you to accept or reject.
      </p>
      <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button asChild className={primaryActionClass}>
          <Link href={routes.vendorMyItems}>
            <UtensilsCrossed className="size-4" aria-hidden />
            View My Items
          </Link>
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.vendorDashboard}>Back to Overview</Link>
        </Button>
      </div>
    </section>
  );
}

function VendorOrdersError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load your incoming orders
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Our kitchen connection had a hiccup. Check your connection and try
        again in a moment.
      </p>
      <div className="mt-6 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button type="button" onClick={onRetry} className={primaryActionClass}>
          <RefreshCw className="size-4" aria-hidden />
          Try Again
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.vendorDashboard}>Back to Overview</Link>
        </Button>
      </div>
    </section>
  );
}
