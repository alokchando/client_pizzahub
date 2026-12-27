"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  ClipboardList,
  LoaderCircle,
  Mail,
  MapPin,
  MessageSquareText,
  Pizza,
  RefreshCw,
  Store,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { OrderStatusBadge } from "@/components/dashboard/order-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api, ApiError } from "@/lib/api";
import { formatMenuPrice } from "@/lib/menu";
import {
  formatDeliveryDate,
  formatOrderPlacedDate,
  getShortOrderId,
  normalizeCustomerOrders,
  normalizeOrderStatus,
} from "@/lib/orders";
import { routes } from "@/lib/navigation";
import type { CustomerOrder, OrderStatus } from "@/types/order";

type LoadStatus = "loading" | "success" | "error";

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const STATUS_HINTS: Partial<Record<OrderStatus, string>> = {
  accepted: "Accepted by the vendor",
  rejected: "Rejected by the vendor",
  cancelled: "Cancelled — no longer active",
  delivered: "Delivered",
  completed: "Completed",
};

export function CustomerOrders() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const [cancelTarget, setCancelTarget] = useState<CustomerOrder | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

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

  const openCancelDialog = useCallback((order: CustomerOrder) => {
    setCancelError(null);
    setCancelTarget(order);
  }, []);

  const closeCancelDialog = useCallback(() => {
    if (isCancelling) return;
    setCancelTarget(null);
    setCancelError(null);
  }, [isCancelling]);

  const confirmCancel = useCallback(async () => {
    if (!cancelTarget || isCancelling) return;

    setIsCancelling(true);
    setCancelError(null);

    try {
      const payload = await api.patch<{
        message?: string;
        order?: { status?: unknown } | null;
      }>(`/api/orders/${encodeURIComponent(cancelTarget.id)}/cancel`);

      const returnedStatus = payload?.order?.status;
      const parsedStatus = normalizeOrderStatus(returnedStatus ?? "cancelled");
      const nextStatus: OrderStatus =
        parsedStatus === "unknown" ? "cancelled" : parsedStatus;
      const nextRawStatus =
        typeof returnedStatus === "string" && returnedStatus.trim()
          ? returnedStatus.trim()
          : "cancelled";

      setOrders((current) =>
        current
          ? current.map((order) =>
              order.id === cancelTarget.id
                ? { ...order, status: nextStatus, rawStatus: nextRawStatus }
                : order
            )
          : current
      );

      toast.success("Order cancelled", {
        description: `${cancelTarget.itemName} is no longer active.`,
      });
      setCancelTarget(null);
      setCancelError(null);
    } catch (error) {
      let message =
        "We couldn't cancel this order right now. Check your connection and try again.";

      if (error instanceof ApiError) {
        if (error.isUnauthorized) {
          message =
            "Your session has expired. Please sign in again to manage your orders.";
        } else if (error.status === 404) {
          message = "This order no longer exists.";
        } else if (error.status === 400 || error.status === 409) {
          message =
            error.message || "This order can no longer be cancelled.";
        } else {
          message = error.message || message;
        }
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }

      setCancelError(message);
      toast.error("Couldn't cancel order", { description: message });
    } finally {
      setIsCancelling(false);
    }
  }, [cancelTarget, isCancelling]);

  const safeOrders = orders ?? [];
  const pendingCount = safeOrders.filter(
    (order) => order.status === "pending"
  ).length;

  return (
    <div>
      {/* Page heading */}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <ClipboardList
              className="size-3.5 text-pizza-orange"
              aria-hidden
            />
            Order History
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            My Orders
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Track every order you&apos;ve placed, from pending requests to
            vendor decisions and deliveries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <Button asChild variant="outline" className={secondaryActionClass}>
            <Link href={routes.customerDashboard}>Overview</Link>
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
        <OrdersLoadingSkeleton />
      ) : status === "error" ? (
        <OrdersError onRetry={retry} />
      ) : safeOrders.length === 0 ? (
        <OrdersEmptyState />
      ) : (
        <>
          <p className="mt-7 text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeOrders.length}
            </strong>{" "}
            {safeOrders.length === 1 ? "order" : "orders"}
            {pendingCount > 0 ? (
              <>
                {" "}
                · <strong className="font-semibold text-pizza-charcoal">{pendingCount}</strong>{" "}
                {pendingCount === 1 ? "order is" : "orders are"} still pending
              </>
            ) : null}
          </p>

          <section aria-label="Your orders" className="mt-4 space-y-4">
            {safeOrders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                onRequestCancel={openCancelDialog}
              />
            ))}
          </section>
        </>
      )}

      {/* Cancel confirmation dialog */}
      <Dialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeCancelDialog();
        }}
      >
        <DialogContent showCloseButton={!isCancelling} className="max-w-md">
          <DialogHeader>
            <span className="mb-1 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <DialogTitle>Cancel this order?</DialogTitle>
            <DialogDescription>
              {cancelTarget ? (
                <>
                  You&apos;re about to cancel{" "}
                  <strong className="font-semibold text-pizza-charcoal">
                    {cancelTarget.itemName}
                  </strong>{" "}
                  scheduled for delivery on{" "}
                  <strong className="font-semibold text-pizza-charcoal">
                    {formatDeliveryDate(cancelTarget.deliveryDate)}
                  </strong>
                  . This can&apos;t be undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {cancelError ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden
              />
              <span>{cancelError}</span>
            </p>
          ) : null}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={closeCancelDialog}
              disabled={isCancelling}
              className="h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary"
            >
              Keep Order
            </Button>
            <Button
              type="button"
              size="lg"
              onClick={() => void confirmCancel()}
              disabled={isCancelling}
              className="h-11 rounded-full bg-destructive px-5 text-sm font-bold text-white shadow-md shadow-destructive/20 hover:bg-destructive/90 focus-visible:ring-destructive/30"
            >
              {isCancelling ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden
                />
              ) : (
                <XCircle className="size-4" aria-hidden />
              )}
              {isCancelling ? "Cancelling…" : "Yes, Cancel Order"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function OrderCard({
  order,
  onRequestCancel,
}: {
  order: CustomerOrder;
  onRequestCancel: (order: CustomerOrder) => void;
}) {
  const canCancel = order.status === "pending";
  const placedDate = formatOrderPlacedDate(order.createdAt);
  const contactName =
    order.vendor?.name &&
    order.vendor.name.toLowerCase() !== order.vendorName.toLowerCase()
      ? order.vendor.name
      : null;
  const vendorEmail = order.vendor?.email ?? null;
  const statusHint = STATUS_HINTS[order.status] ?? null;
  const headingId = `order-title-${order.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className="rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md sm:p-5"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <OrderItemImage order={order} />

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
            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <Store
                  className="size-3.5 shrink-0 text-pizza-orange"
                  aria-hidden
                />
                Vendor
              </dt>
              <dd className="mt-1 min-w-0">
                <p className="font-semibold text-pizza-charcoal">
                  {order.vendorName}
                </p>
                {contactName || vendorEmail ? (
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                    {contactName ? <span>{contactName}</span> : null}
                    {contactName && vendorEmail ? (
                      <span aria-hidden>·</span>
                    ) : null}
                    {vendorEmail ? (
                      <a
                        href={`mailto:${vendorEmail}`}
                        className="inline-flex items-center gap-1 font-medium text-pizza-red transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                      >
                        <Mail className="size-3.5 shrink-0" aria-hidden />
                        <span className="break-all">{vendorEmail}</span>
                      </a>
                    ) : null}
                  </p>
                ) : null}
              </dd>
            </div>

            <div className="min-w-0">
              <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                <CalendarDays
                  className="size-3.5 shrink-0 text-pizza-orange"
                  aria-hidden
                />
                Delivery Date
              </dt>
              <dd className="mt-1 font-semibold text-pizza-charcoal">
                <time dateTime={order.deliveryDate || undefined}>
                  {formatDeliveryDate(order.deliveryDate)}
                </time>
              </dd>
            </div>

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

            {order.specialInstructions ? (
              <div className="min-w-0 sm:col-span-2">
                <dt className="flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <MessageSquareText
                    className="size-3.5 shrink-0 text-pizza-orange"
                    aria-hidden
                  />
                  Special Instructions
                </dt>
                <dd className="mt-1 leading-relaxed break-words whitespace-pre-line text-muted-foreground">
                  {order.specialInstructions}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Item Price
              </span>
              <span className="font-heading text-lg font-extrabold text-pizza-charcoal">
                {formatMenuPrice(order.itemPrice)}
              </span>
              {!canCancel && statusHint ? (
                <span className="text-xs text-muted-foreground">
                  · {statusHint}
                </span>
              ) : null}
            </div>

            {canCancel ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => onRequestCancel(order)}
                className="h-10 w-full rounded-full border-destructive/30 bg-card px-5 text-sm font-semibold text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
              >
                <XCircle className="size-4" aria-hidden />
                Cancel Order
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}

function OrderItemImage({ order }: { order: CustomerOrder }) {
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

function OrdersLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-8 space-y-4"
    >
      <span className="sr-only">Loading your orders…</span>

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

function OrdersEmptyState() {
  return (
    <section
      role="status"
      className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <ClipboardList className="size-8" aria-hidden />
      </span>
      <h2 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        No orders yet
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        When you place your first PizzaHub order, it will show up here with its
        status, delivery details and vendor information.
      </p>
      <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        <Button asChild className={primaryActionClass}>
          <Link href={routes.menu}>
            <UtensilsCrossed className="size-4" aria-hidden />
            Browse Menu
          </Link>
        </Button>
        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.customerDashboard}>Back to Overview</Link>
        </Button>
      </div>
    </section>
  );
}

function OrdersError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/[0.04]"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
        We couldn&apos;t load your orders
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
          <Link href={routes.menu}>Browse Menu</Link>
        </Button>
      </div>
    </section>
  );
}
