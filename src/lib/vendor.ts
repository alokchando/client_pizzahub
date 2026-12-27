import type {
  SubscriptionPlanKey,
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
