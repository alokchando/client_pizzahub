import { formatCategoryLabel, getCategoryKey } from "@/lib/menu";
import type {
  SubscriptionPlanKey,
  VendorMenuItem,
  VendorMenuItemStatus,
  VendorMenuItemSummary,
} from "@/types/vendor";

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

function readPrice(value: unknown): number | null {
  const price =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(price) && price >= 0 ? price : null;
}

function readDateString(value: unknown): string | null {
  const text = readText(value);
  if (!text) return null;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : text;
}

const KNOWN_MENU_ITEM_STATUSES: readonly VendorMenuItemStatus[] = [
  "pending",
  "approved",
  "rejected",
  "inactive",
];

/** Presentation metadata shared by vendor menu status badges and filter pills. */
export const VENDOR_MENU_ITEM_STATUS_META: Record<
  VendorMenuItemStatus,
  { label: string; color: string; badgeClass: string }
> = {
  pending: {
    label: "Pending",
    color: "#f57c00",
    badgeClass: "border-pizza-orange/30 bg-pizza-orange/10 text-[#b45309]",
  },
  approved: {
    label: "Approved",
    color: "#2f855a",
    badgeClass: "border-pizza-basil/30 bg-pizza-basil/10 text-[#276749]",
  },
  rejected: {
    label: "Rejected",
    color: "#d32f2f",
    badgeClass: "border-destructive/25 bg-destructive/10 text-destructive",
  },
  inactive: {
    label: "Inactive",
    color: "#6b7280",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
  unknown: {
    label: "Unknown",
    color: "#9ca3af",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
};

export function normalizeVendorMenuItemStatus(
  value: unknown,
  fallbackInactive = false
): VendorMenuItemStatus {
  const raw = readText(value)?.toLowerCase();
  if (raw === "active") return "approved";
  if (raw && (KNOWN_MENU_ITEM_STATUSES as readonly string[]).includes(raw)) {
    return raw as VendorMenuItemStatus;
  }
  if (!raw && fallbackInactive) return "inactive";
  return "unknown";
}

export function getVendorMenuItemStatusLabel(
  status: VendorMenuItemStatus,
  rawStatus?: string | null
): string {
  if (status !== "unknown") return VENDOR_MENU_ITEM_STATUS_META[status].label;
  const trimmed = readText(rawStatus);
  return trimmed ? formatCategoryLabel(trimmed) : VENDOR_MENU_ITEM_STATUS_META.unknown.label;
}

/** Finds a single menu item object in common create/update API envelopes. */
export function extractRawMenuItemRecord(
  payload: unknown,
  depth = 0
): UnknownRecord | null {
  if (!isRecord(payload) || depth > 2) return null;
  if (readId(payload._id) ?? readId(payload.id)) return payload;

  for (const key of ["item", "menuItem", "data", "result"]) {
    const value = payload[key];
    if (isRecord(value)) {
      const found = extractRawMenuItemRecord(value, depth + 1);
      if (found) return found;
    }
  }

  return null;
}

/** Normalises a single vendor menu item record from the API. */
export function normalizeVendorMenuItem(raw: unknown): VendorMenuItem | null {
  const record = extractRawMenuItemRecord(raw);
  if (!record) return null;

  const id = readId(record._id) ?? readId(record.id);
  if (!id) return null;

  const rawCategory =
    readText(record.category) ?? readText(record.categoryName);
  const rawStatus = readText(record.status);
  const explicitInactive =
    record.isActive === false || record.active === false;
  const status = normalizeVendorMenuItemStatus(rawStatus, explicitInactive);
  const normalizedRawStatus = rawStatus?.toLowerCase() ?? null;

  return {
    id,
    name:
      readText(record.name) ?? readText(record.itemName) ?? "Untitled menu item",
    description: readText(record.description) ?? "",
    category: rawCategory ? formatCategoryLabel(rawCategory) : "Menu",
    categoryKey: rawCategory ? getCategoryKey(rawCategory) : "",
    price: readPrice(record.price),
    location: readText(record.location) ?? "",
    image:
      readText(record.image) ??
      readText(record.imageUrl) ??
      readText(record.imageURL),
    status,
    rawStatus,
    createdAt: readDateString(record.createdAt),
    updatedAt: readDateString(record.updatedAt),
    active:
      status === "approved" ||
      normalizedRawStatus === "active" ||
      normalizedRawStatus === "approved",
  };
}

/** Normalises `GET /api/vendor/menu` into full items for `/dashboard/vendor/my-items`. */
export function normalizeVendorMenuItemList(
  payload: unknown
): VendorMenuItem[] {
  const seen = new Set<string>();
  const items: VendorMenuItem[] = [];

  for (const raw of extractRawMenuItems(payload)) {
    const item = normalizeVendorMenuItem(raw);
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }

  return items;
}

export function getVendorMenuStatusCounts(
  items: readonly VendorMenuItem[]
): {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  inactive: number;
} {
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let inactive = 0;

  for (const item of items) {
    if (item.status === "pending") pending += 1;
    else if (item.status === "approved") approved += 1;
    else if (item.status === "rejected") rejected += 1;
    else if (item.status === "inactive") inactive += 1;
  }

  return {
    total: items.length,
    pending,
    approved,
    rejected,
    inactive,
  };
}

const menuDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export function formatMenuItemDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return menuDateFormatter.format(date);
}

/** Finds the item array in the common vendor menu response envelopes. */
function extractRawMenuItems(payload: unknown, depth = 0): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload) || depth > 2) return [];

  for (const key of ["items", "menuItems", "data", "results"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const nested = extractRawMenuItems(value, depth + 1);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

/**
 * Normalises `GET /api/vendor/menu` into the menu item summaries used by the
 * vendor overview. Items are considered active only when they are approved
 * (or explicitly marked active) and therefore visible on the public menu.
 */
export function normalizeVendorMenuItems(
  payload: unknown
): VendorMenuItemSummary[] {
  const seen = new Set<string>();
  const items: VendorMenuItemSummary[] = [];

  for (const raw of extractRawMenuItems(payload)) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const status = readText(raw.status)?.toLowerCase() ?? null;

    items.push({
      id,
      name:
        readText(raw.name) ?? readText(raw.itemName) ?? "Untitled menu item",
      status,
      active: status === "approved" || status === "active",
    });
  }

  return items;
}

export function getActiveMenuItemCount(
  items: readonly VendorMenuItemSummary[]
): number {
  return items.filter((item) => item.active).length;
}

/** Maps the backend's `subscriptionPlan` value to a known display plan. */
export function normalizeSubscriptionPlan(
  plan?: string | null
): SubscriptionPlanKey {
  return typeof plan === "string" && plan.trim().toLowerCase() === "premium"
    ? "premium"
    : "free";
}

/** Maximum number of counted items allowed on the Free vendor plan. */
export const FREE_PLAN_MENU_LIMIT = 3;

export const FREE_PLAN_LIMIT_FALLBACK_MESSAGE = `Free plan allows up to ${FREE_PLAN_MENU_LIMIT} menu items. Upgrade to Premium for unlimited items.`;

export const MENU_ITEM_LIMITS = {
  name: 80,
  description: 500,
  location: 120,
  price: 10000,
} as const;

export function validateMenuItemName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Item name is required.";
  if (trimmed.length > MENU_ITEM_LIMITS.name) {
    return `Item name must be ${MENU_ITEM_LIMITS.name} characters or fewer.`;
  }
  return undefined;
}

export function validateMenuItemDescription(
  value: string
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Description is required.";
  if (trimmed.length > MENU_ITEM_LIMITS.description) {
    return `Description must be ${MENU_ITEM_LIMITS.description} characters or fewer.`;
  }
  return undefined;
}

export function validateMenuItemLocation(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Location is required.";
  if (trimmed.length > MENU_ITEM_LIMITS.location) {
    return `Location must be ${MENU_ITEM_LIMITS.location} characters or fewer.`;
  }
  return undefined;
}

export function validateMenuItemPrice(input: string): {
  value?: number;
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) return { error: "Price is required." };
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
    return { error: "Enter a valid price, like 16.99." };
  }

  const price = Number(trimmed);
  if (!Number.isFinite(price)) {
    return { error: "Enter a valid price, like 16.99." };
  }
  if (price <= 0) return { error: "Price must be greater than $0." };
  if (price > MENU_ITEM_LIMITS.price) {
    return { error: "Price must be $10,000 or less." };
  }

  return { value: price };
}

/**
 * True when `POST /api/vendor/menu` was rejected because the vendor's Free
 * plan has reached its menu item limit.
 */
export function isFreePlanLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const record = error as { status?: unknown; message?: unknown };
  if (record.status !== 403) return false;

  const message =
    typeof record.message === "string" ? record.message.toLowerCase() : "";
  return (
    message.includes("free plan") ||
    message.includes("up to 3 menu items") ||
    (message.includes("upgrade") && message.includes("menu item")) ||
    (message.includes("limit") && message.includes("menu item"))
  );
}
