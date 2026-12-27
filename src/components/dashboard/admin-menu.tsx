"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Crown,
  LoaderCircle,
  MapPin,
  PauseCircle,
  Pizza,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { MenuItemStatusBadge } from "@/components/dashboard/menu-item-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { formatAdminDate, normalizeAdminMenuItems } from "@/lib/admin";
import { pizzaCategories } from "@/lib/categories";
import { formatMenuPrice } from "@/lib/menu";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { normalizeVendorMenuItemStatus } from "@/lib/vendor";
import type { AdminMenuItem } from "@/types/admin";
import type { VendorMenuItemStatus } from "@/types/vendor";

type LoadStatus = "loading" | "success" | "error";
type StatusFilter = "all" | "pending" | "approved" | "rejected" | "inactive";
type ModerationStatus = "approved" | "rejected" | "inactive";

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const STATUS_ACTION_LABELS: Record<ModerationStatus, { past: string; verb: string }> = {
  approved: { past: "approved", verb: "Approve" },
  rejected: { past: "rejected", verb: "Reject" },
  inactive: { past: "deactivated", verb: "Deactivate" },
};

export function AdminMenu() {
  const [items, setItems] = useState<AdminMenuItem[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [updatingStatusById, setUpdatingStatusById] = useState<
    Record<string, ModerationStatus | undefined>
  >({});

  const [deleteTarget, setDeleteTarget] = useState<AdminMenuItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadMenu() {
      try {
        const payload = await api.get<unknown>("/api/admin/menu", {
          signal: controller.signal,
        });
        if (!active) return;

        setItems(normalizeAdminMenuItems(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadMenu();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const handleModerate = useCallback(
    async (item: AdminMenuItem, nextStatus: ModerationStatus) => {
      if (updatingStatusById[item.id] || item.status === nextStatus) return;

      setUpdatingStatusById((current) => ({ ...current, [item.id]: nextStatus }));

      try {
        const payload = await api.patch<{
          item?: { status?: unknown } | null;
          menuItem?: { status?: unknown } | null;
        }>(`/api/admin/menu/${encodeURIComponent(item.id)}/status`, {
          status: nextStatus,
        });

        const returnedRaw =
          payload?.item?.status ?? payload?.menuItem?.status ?? nextStatus;
        const parsed = normalizeVendorMenuItemStatus(returnedRaw);
        const resolvedStatus: VendorMenuItemStatus =
          parsed === "unknown" ? nextStatus : parsed;

        setItems((current) =>
          current
            ? current.map((entry) =>
                entry.id === item.id
                  ? {
                      ...entry,
                      status: resolvedStatus,
                      rawStatus:
                        typeof returnedRaw === "string"
                          ? returnedRaw
                          : nextStatus,
                    }
                  : entry
              )
            : current
        );

        toast.success(`Menu item ${STATUS_ACTION_LABELS[nextStatus].past}`, {
          description: `${item.name} is now ${STATUS_ACTION_LABELS[nextStatus].past}.`,
        });
      } catch (error) {
        let message = `We couldn't update the status for ${item.name}. Please try again.`;
        if (error instanceof ApiError) {
          message = error.message || message;
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }
        toast.error("Couldn't update item status", { description: message });
      } finally {
        setUpdatingStatusById((current) => {
          const next = { ...current };
          delete next[item.id];
          return next;
        });
      }
    },
    [updatingStatusById]
  );

  const openDeleteDialog = useCallback((item: AdminMenuItem) => {
    setDeleteError(null);
    setDeleteTarget(item);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    if (isDeleting) return;
    setDeleteTarget(null);
    setDeleteError(null);
  }, [isDeleting]);

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      await api.delete(`/api/admin/menu/${encodeURIComponent(deleteTarget.id)}`);

      setItems((current) =>
        current ? current.filter((entry) => entry.id !== deleteTarget.id) : current
      );

      toast.success("Menu item deleted", {
        description: `${deleteTarget.name} has been permanently removed.`,
      });
      setDeleteTarget(null);
      setDeleteError(null);
    } catch (error) {
      let message = "We couldn't delete this menu item right now. Please try again.";
      if (error instanceof ApiError) {
        message = error.message || message;
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }
      setDeleteError(message);
      toast.error("Couldn't delete menu item", { description: message });
    } finally {
      setIsDeleting(false);
    }
  }, [deleteTarget, isDeleting]);

  const safeItems = useMemo(() => items ?? [], [items]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let inactive = 0;

    for (const item of safeItems) {
      if (item.status === "pending") pending += 1;
      else if (item.status === "approved") approved += 1;
      else if (item.status === "rejected") rejected += 1;
      else if (item.status === "inactive") inactive += 1;
    }

    return { total: safeItems.length, pending, approved, rejected, inactive };
  }, [safeItems]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return safeItems.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.categoryKey !== categoryFilter) {
        return false;
      }
      if (!query) return true;

      return (
        item.name.toLowerCase().includes(query) ||
        item.vendorName.toLowerCase().includes(query) ||
        (item.vendorEmail?.toLowerCase().includes(query) ?? false) ||
        item.location.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query)
      );
    });
  }, [categoryFilter, safeItems, searchQuery, statusFilter]);

  const hasActiveFilters =
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    searchQuery.trim() !== "";

  const statusTabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: "all", label: "All", count: counts.total },
    { key: "pending", label: "Pending", count: counts.pending },
    { key: "approved", label: "Approved", count: counts.approved },
    { key: "rejected", label: "Rejected", count: counts.rejected },
    { key: "inactive", label: "Inactive", count: counts.inactive },
  ];

  return (
    <div>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
            <ShieldCheck className="size-3.5 text-pizza-orange" aria-hidden />
            Admin Dashboard
          </p>
          <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
            Manage Menu Items
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Review vendor submissions and approve, reject, deactivate, or delete
            dishes across PizzaHub.
          </p>
        </div>

        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.adminDashboard}>Overview</Link>
        </Button>
      </header>

      {status === "loading" ? (
        <AdminMenuSkeleton />
      ) : status === "error" ? (
        <AdminMenuError onRetry={retry} />
      ) : safeItems.length === 0 ? (
        <section
          role="status"
          className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center"
        >
          <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
            <UtensilsCrossed className="size-8" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
            No menu items yet
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Items submitted by vendors will appear here for review.
          </p>
        </section>
      ) : (
        <>
          {/* Filter + search toolbar */}
          <section
            aria-label="Filter menu items"
            className="mt-7 space-y-3 rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <div
              role="tablist"
              aria-label="Filter menu items by status"
              className="flex flex-wrap items-center gap-2"
            >
              {statusTabs.map((tab) => {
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

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search item, vendor, location…"
                  aria-label="Search menu items"
                  className="h-10 rounded-xl border-input bg-background/70 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </div>

              <div className="relative w-full sm:w-56">
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  aria-label="Filter menu items by category"
                  className="h-10 w-full appearance-none rounded-xl border border-input bg-background/70 pr-10 pl-3.5 text-sm font-medium text-foreground transition-colors outline-none focus-visible:border-pizza-orange focus-visible:ring-2 focus-visible:ring-pizza-orange/25"
                >
                  <option value="all">All categories</option>
                  {pizzaCategories.map((cat) => (
                    <option key={cat.slug} value={cat.slug}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
              </div>
            </div>
          </section>

          <p className="mt-5 text-sm text-muted-foreground">
            Showing{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {filteredItems.length}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeItems.length}
            </strong>{" "}
            {safeItems.length === 1 ? "item" : "items"}
            {counts.pending > 0 ? (
              <>
                {" · "}
                <strong className="font-semibold text-pizza-charcoal">
                  {counts.pending}
                </strong>{" "}
                pending approval
              </>
            ) : null}
          </p>

          {filteredItems.length === 0 ? (
            <section
              role="status"
              className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
              <Search className="size-7 text-pizza-orange" aria-hidden />
              <h2 className="mt-3 font-heading text-xl font-extrabold text-pizza-charcoal">
                No menu items match your filters
              </h2>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setStatusFilter("all");
                    setCategoryFilter("all");
                    setSearchQuery("");
                  }}
                  className={cn(secondaryActionClass, "mt-4")}
                >
                  Clear filters
                </Button>
              ) : null}
            </section>
          ) : (
            <section aria-label="Menu items for moderation" className="mt-4 space-y-4">
              {filteredItems.map((item) => {
                const pendingAction = updatingStatusById[item.id];
                const isBusy = Boolean(pendingAction);

                return (
                  <article
                    key={item.id}
                    className="rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04] transition-shadow hover:shadow-md sm:p-5"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start">
                      <AdminMenuThumb item={item} />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h2 className="font-heading text-lg font-extrabold tracking-tight text-pizza-charcoal">
                              {item.name}
                            </h2>
                            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1 font-semibold text-pizza-charcoal">
                                {item.vendorPlan === "premium" ? (
                                  <Crown
                                    className="size-3 text-pizza-orange"
                                    aria-hidden
                                  />
                                ) : null}
                                {item.vendorName}
                              </span>
                              {item.vendorEmail ? (
                                <>
                                  <span aria-hidden>·</span>
                                  <span className="truncate">
                                    {item.vendorEmail}
                                  </span>
                                </>
                              ) : null}
                              <span aria-hidden>·</span>
                              <span>{formatAdminDate(item.createdAt)}</span>
                            </p>
                          </div>
                          <MenuItemStatusBadge
                            status={item.status}
                            rawStatus={item.rawStatus}
                          />
                        </div>

                        {item.description ? (
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        ) : null}

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                          <span className="inline-flex rounded-full border border-border bg-background/70 px-2.5 py-0.5 font-semibold text-pizza-charcoal">
                            {item.category}
                          </span>
                          <span className="font-heading text-sm font-extrabold text-pizza-charcoal tabular-nums">
                            {formatMenuPrice(item.price)}
                          </span>
                          {item.location ? (
                            <span className="inline-flex items-center gap-1 text-muted-foreground">
                              <MapPin
                                className="size-3.5 text-pizza-orange"
                                aria-hidden
                              />
                              {item.location}
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy || item.status === "approved"}
                            onClick={() => void handleModerate(item, "approved")}
                            className="h-9 rounded-full bg-pizza-basil px-3.5 text-xs font-semibold text-white hover:bg-[#276749] disabled:opacity-50"
                          >
                            {pendingAction === "approved" ? (
                              <LoaderCircle
                                className="size-3.5 animate-spin"
                                aria-hidden
                              />
                            ) : (
                              <CheckCircle2 className="size-3.5" aria-hidden />
                            )}
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy || item.status === "rejected"}
                            onClick={() => void handleModerate(item, "rejected")}
                            className="h-9 rounded-full border-destructive/30 bg-card px-3.5 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                          >
                            {pendingAction === "rejected" ? (
                              <LoaderCircle
                                className="size-3.5 animate-spin"
                                aria-hidden
                              />
                            ) : (
                              <XCircle className="size-3.5" aria-hidden />
                            )}
                            Reject
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy || item.status === "inactive"}
                            onClick={() => void handleModerate(item, "inactive")}
                            className="h-9 rounded-full border-border bg-card px-3.5 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-50"
                          >
                            {pendingAction === "inactive" ? (
                              <LoaderCircle
                                className="size-3.5 animate-spin"
                                aria-hidden
                              />
                            ) : (
                              <PauseCircle className="size-3.5" aria-hidden />
                            )}
                            Deactivate
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => openDeleteDialog(item)}
                            className="h-9 rounded-full px-3.5 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:ml-auto"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      {/* Delete confirmation modal */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) closeDeleteDialog();
        }}
      >
        <DialogContent showCloseButton={!isDeleting} className="max-w-md">
          <DialogHeader>
            <span className="mb-1 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
              <AlertTriangle className="size-6" aria-hidden />
            </span>
            <DialogTitle>Delete this menu item?</DialogTitle>
            <DialogDescription>
              {deleteTarget ? (
                <>
                  You&apos;re about to permanently delete{" "}
                  <strong className="font-semibold text-pizza-charcoal">
                    {deleteTarget.name}
                  </strong>{" "}
                  by{" "}
                  <strong className="font-semibold text-pizza-charcoal">
                    {deleteTarget.vendorName}
                  </strong>
                  . This can&apos;t be undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {deleteError ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{deleteError}</span>
            </p>
          ) : null}

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={closeDeleteDialog}
              disabled={isDeleting}
              className={secondaryActionClass}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void confirmDelete()}
              disabled={isDeleting}
              className="h-11 rounded-full bg-destructive px-5 text-sm font-bold text-white shadow-md shadow-destructive/20 hover:bg-destructive/90"
            >
              {isDeleting ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Trash2 className="size-4" aria-hidden />
              )}
              {isDeleting ? "Deleting…" : "Yes, Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminMenuThumb({ item }: { item: AdminMenuItem }) {
  const [failed, setFailed] = useState(false);

  if (!item.image || failed) {
    return (
      <div
        role="img"
        aria-label={`${item.name} — image unavailable`}
        className="flex size-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pizza-red/20 via-pizza-orange/15 to-pizza-cheese/25 sm:size-28"
      >
        <Pizza className="size-10 text-pizza-orange/65" aria-hidden />
      </div>
    );
  }

  return (
    <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-pizza-charcoal sm:size-28">
      <Image
        src={item.image}
        alt={item.name}
        fill
        unoptimized
        sizes="112px"
        onError={() => setFailed(true)}
        className="object-cover"
      />
    </div>
  );
}

function AdminMenuSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-7 space-y-4"
    >
      <span className="sr-only">Loading menu items…</span>
      <div
        aria-hidden
        className="h-24 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          aria-hidden
          className="h-36 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

function AdminMenuError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
        We couldn&apos;t load menu items
      </h2>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Check your connection and try again in a moment.
      </p>
      <Button
        type="button"
        onClick={onRetry}
        className={cn(primaryActionClass, "mt-6")}
      >
        <RefreshCw className="size-4" aria-hidden />
        Try Again
      </Button>
    </section>
  );
}
