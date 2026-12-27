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
