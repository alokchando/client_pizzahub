import { formatCategoryLabel, getCategoryKey } from "@/lib/menu";
import {
  normalizeSubscriptionPlan,
  normalizeVendorMenuItemStatus,
} from "@/lib/vendor";
import { normalizeUserRole } from "@/types/auth";
import type {
  AdminMenuItem,
  AdminStats,
  AdminTransaction,
  AdminUserRecord,
} from "@/types/admin";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function readId(value: unknown): string | null {
  const direct = readText(value);
  if (direct) return direct;

  if (isRecord(value)) {
    return (
      readText(value.$oid) ?? readText(value._id) ?? readText(value.id) ?? null
    );
  }

  return null;
}

function readNumber(value: unknown): number {
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function readOptionalPrice(value: unknown): number | null {
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(num) && num >= 0 ? num : null;
}

function readDateString(value: unknown): string | null {
  const text = readText(value);
  if (!text) return null;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : text;
}

function extractArray(
  payload: unknown,
  keys: readonly string[],
  depth = 0
): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload) || depth > 2) return [];

  for (const key of keys) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const nested = extractArray(value, keys, depth + 1);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

/** Normalises `GET /api/admin/stats` into the six dashboard stat counters. */
export function normalizeAdminStats(payload: unknown): AdminStats {
  const root = isRecord(payload) ? payload : {};
  const source = isRecord(root.stats)
    ? root.stats
    : isRecord(root.data)
      ? root.data
      : root;

  return {
    totalUsers: readNumber(source.totalUsers ?? source.users),
    totalVendors: readNumber(source.totalVendors ?? source.vendors),
    totalCustomers: readNumber(source.totalCustomers ?? source.customers),
    totalMenuItems: readNumber(source.totalMenuItems ?? source.menuItems ?? source.items),
    pendingMenuItems: readNumber(source.pendingMenuItems ?? source.pendingItems),
    totalTransactions: readNumber(source.totalTransactions ?? source.transactions),
  };
}

/** Normalises `GET /api/admin/users`. */
export function normalizeAdminUsers(payload: unknown): AdminUserRecord[] {
  const seen = new Set<string>();
  const users: AdminUserRecord[] = [];

  for (const raw of extractArray(payload, ["users", "data", "results"])) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const email = readText(raw.email) ?? "";
    const fallbackName = email ? email.split("@")[0] : "PizzaHub User";

    users.push({
      id,
      name: readText(raw.name) ?? fallbackName,
      email,
      image: readText(raw.image) ?? readText(raw.imageUrl),
      role: normalizeUserRole(readText(raw.role)),
      businessName:
        readText(raw.businessName) ?? readText(raw.business_name) ?? null,
      isBlocked: raw.isBlocked === true,
      subscriptionPlan: normalizeSubscriptionPlan(
        readText(raw.subscriptionPlan)
      ),
      subscriptionExpiresAt: readDateString(raw.subscriptionExpiresAt),
      createdAt: readDateString(raw.createdAt),
    });
  }

  return users;
}

/** Normalises `GET /api/admin/menu`. */
export function normalizeAdminMenuItems(payload: unknown): AdminMenuItem[] {
  const seen = new Set<string>();
  const items: AdminMenuItem[] = [];

  for (const raw of extractArray(payload, [
    "items",
    "menuItems",
    "data",
    "results",
  ])) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const vendor = isRecord(raw.vendor)
      ? raw.vendor
      : isRecord(raw.vendorId)
        ? raw.vendorId
        : null;
    const rawCategory =
      readText(raw.category) ?? readText(raw.categoryName);
    const rawStatus = readText(raw.status);
    const explicitInactive =
      raw.isActive === false || raw.active === false;

    const vendorName =
      readText(vendor?.businessName) ??
      readText(vendor?.name) ??
      readText(raw.vendorBusinessName) ??
      readText(raw.vendorName) ??
      readText(raw.businessName) ??
      "PizzaHub Vendor";

    const rawVendorPlan =
      readText(vendor?.subscriptionPlan) ?? readText(raw.vendorPlan);

    items.push({
      id,
      name:
        readText(raw.name) ?? readText(raw.itemName) ?? "Untitled menu item",
      description: readText(raw.description) ?? "",
      category: rawCategory ? formatCategoryLabel(rawCategory) : "Menu",
      categoryKey: rawCategory ? getCategoryKey(rawCategory) : "",
      price: readOptionalPrice(raw.price),
      location: readText(raw.location) ?? "",
      image:
        readText(raw.image) ??
        readText(raw.imageUrl) ??
        readText(raw.imageURL),
      status: normalizeVendorMenuItemStatus(rawStatus, explicitInactive),
      rawStatus,
      vendorName,
      vendorEmail: readText(vendor?.email) ?? readText(raw.vendorEmail) ?? null,
      vendorPlan: rawVendorPlan
        ? normalizeSubscriptionPlan(rawVendorPlan)
        : null,
      createdAt: readDateString(raw.createdAt),
    });
  }

  return items;
}

/** Normalises `GET /api/admin/transactions`. */
export function normalizeAdminTransactions(
  payload: unknown
): AdminTransaction[] {
  const seen = new Set<string>();
  const rows: AdminTransaction[] = [];

  for (const raw of extractArray(payload, [
    "transactions",
    "payments",
    "data",
    "results",
  ])) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const vendor = isRecord(raw.vendor)
      ? raw.vendor
      : isRecord(raw.vendorId)
        ? raw.vendorId
        : null;

    const amountValue =
      readOptionalPrice(raw.amount) ?? readOptionalPrice(raw.amountTotal);
    const rawCurrency = (readText(raw.currency) ?? "usd").toUpperCase();
    const rawStatus =
      readText(raw.paymentStatus) ?? readText(raw.status) ?? "paid";
    const planText =
      readText(raw.plan) ?? readText(raw.subscriptionPlan) ?? "Premium";

    rows.push({
      id,
      vendorName:
        readText(vendor?.businessName) ??
        readText(vendor?.name) ??
        readText(raw.vendorBusinessName) ??
        readText(raw.vendorName) ??
        "Vendor",
      vendorEmail:
        readText(vendor?.email) ?? readText(raw.vendorEmail) ?? null,
      plan: formatCategoryLabel(planText),
      amount: amountValue,
      currency: rawCurrency,
      paymentStatus: rawStatus.toLowerCase(),
      reference:
        readText(raw.stripeSessionId) ??
        readText(raw.sessionId) ??
        readText(raw.transactionId) ??
        null,
      createdAt: readDateString(raw.createdAt ?? raw.paidAt),
    });
  }

  return rows;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatAdminDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

/**
 * Formats a transaction amount defensively.
 * Stripe Checkout stores amounts in cents (`amountTotal` / integer `amount >= 100`
 * if coming straight from Stripe); values like `19.99` are already major units.
 * If the backend passes `amount` as major units (or dollars), keep it as-is;
 * only divide when explicitly provided as cents or `amountTotal` >= 100? Actually
 * stick to exact currency formatting without guessing — display numeric value directly.
 */
export function formatTransactionAmount(
  amount: number | null,
  currency: string
): string {
  if (amount === null) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}
