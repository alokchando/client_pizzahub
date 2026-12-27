"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Crown,
  LoaderCircle,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { formatAdminDate, normalizeAdminUsers } from "@/lib/admin";
import { roleLabels, routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { AdminUserRecord } from "@/types/admin";
import { getInitials, type UserRole } from "@/types/auth";

type LoadStatus = "loading" | "success" | "error";
type RoleFilter = "all" | UserRole;

const roleBadgeStyles: Record<UserRole, string> = {
  customer: "border-pizza-orange/25 bg-pizza-orange/12 text-[#b45309]",
  vendor: "border-pizza-basil/25 bg-pizza-basil/12 text-[#276749]",
  admin: "border-pizza-red/25 bg-pizza-red/10 text-pizza-red-dark",
};

const secondaryActionClass =
  "h-11 rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground hover:bg-secondary";

const primaryActionClass =
  "h-11 rounded-full bg-pizza-red px-5 text-sm font-semibold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

export function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUserRecord[] | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadUsers() {
      try {
        const payload = await api.get<unknown>("/api/admin/users", {
          signal: controller.signal,
        });
        if (!active) return;

        setUsers(normalizeAdminUsers(payload));
        setStatus("success");
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setStatus("error");
      }
    }

    void loadUsers();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus("loading");
    setAttempt((current) => current + 1);
  }, []);

  const handleToggleBlock = useCallback(
    async (target: AdminUserRecord) => {
      if (updatingIds[target.id]) return;
      if (currentUser && target.id === currentUser.id) return;

      const nextBlocked = !target.isBlocked;
      setUpdatingIds((current) => ({ ...current, [target.id]: true }));

      try {
        const payload = await api.patch<{
          user?: { isBlocked?: unknown } | null;
        }>(`/api/admin/users/${encodeURIComponent(target.id)}/block`, {
          isBlocked: nextBlocked,
        });

        const serverBlocked =
          typeof payload?.user?.isBlocked === "boolean"
            ? payload.user.isBlocked
            : nextBlocked;

        setUsers((current) =>
          current
            ? current.map((entry) =>
                entry.id === target.id
                  ? { ...entry, isBlocked: serverBlocked }
                  : entry
              )
            : current
        );

        toast.success(
          serverBlocked ? "User blocked" : "User unblocked",
          {
            description: `${target.name} can ${serverBlocked ? "no longer" : "now"} access PizzaHub.`,
          }
        );
      } catch (error) {
        let message = `We couldn't ${nextBlocked ? "block" : "unblock"} this user right now. Please try again.`;

        if (error instanceof ApiError) {
          message = error.message || message;
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }

        toast.error(
          nextBlocked ? "Couldn't block user" : "Couldn't unblock user",
          { description: message }
        );
      } finally {
        setUpdatingIds((current) => {
          const next = { ...current };
          delete next[target.id];
          return next;
        });
      }
    },
    [currentUser, updatingIds]
  );

  const safeUsers = useMemo(() => users ?? [], [users]);

  const roleCounts = useMemo(() => {
    let customer = 0;
    let vendor = 0;
    let admin = 0;

    for (const entry of safeUsers) {
      if (entry.role === "customer") customer += 1;
      else if (entry.role === "vendor") vendor += 1;
      else if (entry.role === "admin") admin += 1;
    }

    return { all: safeUsers.length, customer, vendor, admin };
  }, [safeUsers]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return safeUsers.filter((entry) => {
      if (roleFilter !== "all" && entry.role !== roleFilter) return false;
      if (!query) return true;

      return (
        entry.name.toLowerCase().includes(query) ||
        entry.email.toLowerCase().includes(query) ||
        (entry.businessName?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [roleFilter, safeUsers, searchQuery]);

  const hasActiveFilters = roleFilter !== "all" || searchQuery.trim() !== "";

  const tabs: Array<{ key: RoleFilter; label: string; count: number }> = [
    { key: "all", label: "All", count: roleCounts.all },
    { key: "customer", label: "Customers", count: roleCounts.customer },
    { key: "vendor", label: "Vendors", count: roleCounts.vendor },
    { key: "admin", label: "Admins", count: roleCounts.admin },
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
            Manage Users
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Search registered accounts, filter by role, and block or unblock
            access when needed.
          </p>
        </div>

        <Button asChild variant="outline" className={secondaryActionClass}>
          <Link href={routes.adminDashboard}>Overview</Link>
        </Button>
      </header>

      {status === "loading" ? (
        <AdminUsersSkeleton />
      ) : status === "error" ? (
        <AdminUsersError onRetry={retry} />
      ) : safeUsers.length === 0 ? (
        <section
          role="status"
          className="mt-8 flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-14 text-center"
        >
          <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
            <Users className="size-8" aria-hidden />
          </span>
          <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
            No users found
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Registered customers, vendors, and admins will appear here.
          </p>
        </section>
      ) : (
        <>
          {/* Filter + search toolbar */}
          <section
            aria-label="Filter users"
            className="mt-7 rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div
                role="tablist"
                aria-label="Filter users by role"
                className="flex flex-wrap items-center gap-2"
              >
                {tabs.map((tab) => {
                  const selected = roleFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setRoleFilter(tab.key)}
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
                  placeholder="Search name or email…"
                  aria-label="Search users by name or email"
                  className="h-10 rounded-xl border-input bg-background/70 pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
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
              {filteredUsers.length}
            </strong>{" "}
            of{" "}
            <strong className="font-semibold text-pizza-charcoal">
              {safeUsers.length}
            </strong>{" "}
            {safeUsers.length === 1 ? "user" : "users"}
          </p>

          {filteredUsers.length === 0 ? (
            <section
              role="status"
              className="mt-4 flex flex-col items-center rounded-3xl border border-dashed border-border bg-card px-6 py-12 text-center"
            >
              <Search className="size-7 text-pizza-orange" aria-hidden />
              <h2 className="mt-3 font-heading text-xl font-extrabold text-pizza-charcoal">
                No users match your filters
              </h2>
              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setRoleFilter("all");
                    setSearchQuery("");
                  }}
                  className={cn(secondaryActionClass, "mt-4")}
                >
                  Clear filters
                </Button>
              ) : null}
            </section>
          ) : (
            <>
              {/* Desktop table */}
              <div className="mt-4 hidden overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/[0.04] lg:block">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/80 bg-muted/40 text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                        <th scope="col" className="py-3.5 pr-4 pl-5">
                          User
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Role
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Plan / Kitchen
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Status
                        </th>
                        <th scope="col" className="px-4 py-3.5">
                          Joined
                        </th>
                        <th scope="col" className="py-3.5 pr-5 pl-4 text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {filteredUsers.map((entry) => {
                        const isSelf = currentUser?.id === entry.id;
                        const isBusy = Boolean(updatingIds[entry.id]);

                        return (
                          <tr
                            key={entry.id}
                            className="transition-colors hover:bg-muted/25"
                          >
                            <td className="py-3.5 pr-4 pl-5 align-middle">
                              <div className="flex items-center gap-3">
                                <Avatar className="size-10 shrink-0 ring-2 ring-pizza-orange/20">
                                  {entry.image ? (
                                    <AvatarImage
                                      src={entry.image}
                                      alt={entry.name}
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : null}
                                  <AvatarFallback className="bg-pizza-red/12 text-xs font-bold text-pizza-red">
                                    {getInitials(entry.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="truncate font-heading text-sm font-extrabold text-pizza-charcoal">
                                    {entry.name}
                                    {isSelf ? (
                                      <span className="ml-1.5 text-[0.6875rem] font-semibold text-muted-foreground">
                                        (You)
                                      </span>
                                    ) : null}
                                  </p>
                                  <p className="truncate text-xs text-muted-foreground">
                                    {entry.email || "—"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={cn(
                                  "inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold",
                                  roleBadgeStyles[entry.role]
                                )}
                              >
                                {roleLabels[entry.role]}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle text-xs">
                              {entry.role === "vendor" ? (
                                <div className="space-y-0.5">
                                  <p className="flex items-center gap-1 font-semibold text-pizza-charcoal">
                                    {entry.subscriptionPlan === "premium" ? (
                                      <Crown
                                        className="size-3.5 text-pizza-orange"
                                        aria-hidden
                                      />
                                    ) : (
                                      <Store
                                        className="size-3.5 text-muted-foreground"
                                        aria-hidden
                                      />
                                    )}
                                    {entry.subscriptionPlan === "premium"
                                      ? "Premium"
                                      : "Free"}
                                  </p>
                                  {entry.businessName ? (
                                    <p className="truncate text-muted-foreground">
                                      {entry.businessName}
                                    </p>
                                  ) : null}
                                </div>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <UserStatusBadge blocked={entry.isBlocked} />
                            </td>
                            <td className="px-4 py-3.5 align-middle text-xs whitespace-nowrap text-muted-foreground">
                              {formatAdminDate(entry.createdAt)}
                            </td>
                            <td className="py-3.5 pr-5 pl-4 text-right align-middle whitespace-nowrap">
                              {isSelf ? (
                                <span className="text-xs font-medium text-muted-foreground">
                                  Current admin
                                </span>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isBusy}
                                  onClick={() => void handleToggleBlock(entry)}
                                  className={cn(
                                    "h-9 rounded-full px-3.5 text-xs font-semibold",
                                    entry.isBlocked
                                      ? "border-pizza-basil/30 bg-card text-[#276749] hover:bg-pizza-basil/10 hover:text-[#276749]"
                                      : "border-destructive/30 bg-card text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  )}
                                >
                                  {isBusy ? (
                                    <LoaderCircle
                                      className="size-3.5 animate-spin"
                                      aria-hidden
                                    />
                                  ) : entry.isBlocked ? (
                                    <CheckCircle2
                                      className="size-3.5"
                                      aria-hidden
                                    />
                                  ) : (
                                    <Ban className="size-3.5" aria-hidden />
                                  )}
                                  {isBusy
                                    ? entry.isBlocked
                                      ? "Unblocking…"
                                      : "Blocking…"
                                    : entry.isBlocked
                                      ? "Unblock"
                                      : "Block"}
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile / tablet cards */}
              <section
                aria-label="Registered users"
                className="mt-4 grid gap-4 sm:grid-cols-2 lg:hidden"
              >
                {filteredUsers.map((entry) => {
                  const isSelf = currentUser?.id === entry.id;
                  const isBusy = Boolean(updatingIds[entry.id]);

                  return (
                    <article
                      key={entry.id}
                      className="flex flex-col rounded-3xl border border-border/80 bg-card p-4 shadow-sm shadow-pizza-charcoal/[0.04]"
                    >
                      <div className="flex items-start gap-3">
                        <Avatar className="size-11 shrink-0 ring-2 ring-pizza-orange/20">
                          {entry.image ? (
                            <AvatarImage
                              src={entry.image}
                              alt={entry.name}
                              referrerPolicy="no-referrer"
                            />
                          ) : null}
                          <AvatarFallback className="bg-pizza-red/12 text-xs font-bold text-pizza-red">
                            {getInitials(entry.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate font-heading text-base font-extrabold text-pizza-charcoal">
                            {entry.name}
                          </h2>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                            <Mail className="size-3 shrink-0" aria-hidden />
                            <span className="truncate">
                              {entry.email || "—"}
                            </span>
                          </p>
                        </div>
                        <UserStatusBadge blocked={entry.isBlocked} />
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 font-bold",
                            roleBadgeStyles[entry.role]
                          )}
                        >
                          {roleLabels[entry.role]}
                        </span>
                        {entry.role === "vendor" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-semibold text-pizza-charcoal">
                            {entry.subscriptionPlan === "premium" ? (
                              <Crown
                                className="size-3 text-pizza-orange"
                                aria-hidden
                              />
                            ) : null}
                            {entry.subscriptionPlan === "premium"
                              ? "Premium"
                              : "Free"}
                          </span>
                        ) : null}
                        <span className="text-muted-foreground">
                          Joined {formatAdminDate(entry.createdAt)}
                        </span>
                      </div>

                      {entry.businessName ? (
                        <p className="mt-2 text-xs font-medium text-muted-foreground">
                          Kitchen: {entry.businessName}
                        </p>
                      ) : null}

                      {!isSelf ? (
                        <div className="mt-4 border-t border-border/70 pt-3">
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => void handleToggleBlock(entry)}
                            className={cn(
                              "h-9 w-full rounded-full text-xs font-semibold",
                              entry.isBlocked
                                ? "border-pizza-basil/30 bg-card text-[#276749] hover:bg-pizza-basil/10"
                                : "border-destructive/30 bg-card text-destructive hover:bg-destructive/10"
                            )}
                          >
                            {isBusy ? (
                              <LoaderCircle
                                className="size-3.5 animate-spin"
                                aria-hidden
                              />
                            ) : entry.isBlocked ? (
                              <CheckCircle2 className="size-3.5" aria-hidden />
                            ) : (
                              <Ban className="size-3.5" aria-hidden />
                            )}
                            {isBusy
                              ? entry.isBlocked
                                ? "Unblocking…"
                                : "Blocking…"
                              : entry.isBlocked
                                ? "Unblock User"
                                : "Block User"}
                          </Button>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function UserStatusBadge({ blocked }: { blocked: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold",
        blocked
          ? "border-destructive/25 bg-destructive/10 text-destructive"
          : "border-pizza-basil/25 bg-pizza-basil/10 text-[#276749]"
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          blocked ? "bg-destructive" : "bg-pizza-basil"
        )}
      />
      {blocked ? "Blocked" : "Active"}
    </span>
  );
}

function AdminUsersSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="mt-7 space-y-4"
    >
      <span className="sr-only">Loading users…</span>
      <div
        aria-hidden
        className="h-16 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />
      <div
        aria-hidden
        className="h-80 animate-pulse rounded-3xl border border-border/70 bg-card motion-reduce:animate-none"
      />
    </div>
  );
}

function AdminUsersError({ onRetry }: { onRetry: () => void }) {
  return (
    <section
      role="alert"
      className="mt-8 flex flex-col items-center rounded-3xl border border-destructive/20 bg-card px-6 py-12 text-center"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive ring-1 ring-destructive/20">
        <AlertCircle className="size-8" aria-hidden />
      </span>
      <h2 className="mt-4 font-heading text-2xl font-extrabold text-pizza-charcoal">
        We couldn&apos;t load users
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
