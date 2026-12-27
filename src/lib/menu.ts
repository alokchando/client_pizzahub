import { routes } from "@/lib/navigation";
import type { FeaturedMenuItem } from "@/types/menu";

/** Query sent to `GET /api/menu` for the Home page featured grid. */
export const FEATURED_MENU_QUERY = { featured: "true" } as const;

const FALLBACK_VENDOR_NAME = "PizzaHub Vendor";
const OBJECT_ID_RE = /^[a-f\d]{24}$/i;

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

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

/** Finds the item array in the common API response envelopes. */
function extractRawItems(payload: unknown, depth = 0): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload) || depth > 2) return [];

  for (const key of ["items", "menuItems", "data", "results"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const nested = extractRawItems(value, depth + 1);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

/**
 * The API only returns approved items, but we check again so pending or
 * rejected dishes can never leak into the public Home page grid.
 */
function isApprovedItem(item: UnknownRecord): boolean {
  const status = readText(item.status)?.toLowerCase();
  return !status || status === "approved";
}

function formatCategoryLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function resolveVendorName(item: UnknownRecord): string {
  const candidates: unknown[] = [];

  for (const [key, source] of [
    ["vendor", item.vendor],
    ["vendorId", item.vendorId],
  ] as const) {
    if (isRecord(source)) {
      candidates.push(
        source.businessName,
        source.business_name,
        source.name,
        source.vendorName,
        source.vendor_name,
        source.restaurantName,
        source.shopName
      );
    } else if (key === "vendor" && typeof source === "string") {
      // Some payloads use a plain vendor name; never treat vendorId as one.
      const value = source.trim();
      if (value && !OBJECT_ID_RE.test(value)) candidates.push(value);
    }
  }

  candidates.push(
    item.vendorName,
    item.vendor_name,
    item.businessName,
    item.business_name,
    item.vendorBusinessName
  );

  for (const candidate of candidates) {
    const name = readText(candidate);
    if (name) return name;
  }

  return FALLBACK_VENDOR_NAME;
}

function normalizeMenuItem(item: UnknownRecord): FeaturedMenuItem | null {
  const id = readId(item._id) ?? readId(item.id);
  if (!id) return null;

  const rawCategory = readText(item.category) ?? readText(item.categoryName);

  return {
    id,
    name: readText(item.name) ?? readText(item.itemName) ?? "Untitled menu item",
    category: rawCategory ? formatCategoryLabel(rawCategory) : "Menu",
    price: readPrice(item.price),
    location: readText(item.location) ?? "Location unavailable",
    vendorName: resolveVendorName(item),
    image:
      readText(item.image) ??
      readText(item.imageUrl) ??
      readText(item.imageURL),
  };
}

/**
 * Normalises any supported `GET /api/menu?featured=true` response into the
 * approved, display-ready items used by the featured grid.
 */
export function normalizeFeaturedMenu(payload: unknown): FeaturedMenuItem[] {
  const seen = new Set<string>();
  const items: FeaturedMenuItem[] = [];

  for (const raw of extractRawItems(payload)) {
    if (!isRecord(raw) || !isApprovedItem(raw)) continue;

    const item = normalizeMenuItem(raw);
    if (!item || seen.has(item.id)) continue;

    seen.add(item.id);
    items.push(item);
  }

  return items;
}

/** Formats a menu price as USD, e.g. `$14.99`. */
export function formatMenuPrice(price: number | null): string {
  return price === null ? "Price unavailable" : usdFormatter.format(price);
}

/** Public details page for a menu item. */
export function getMenuItemHref(id: string): string {
  return `${routes.menu}/${encodeURIComponent(id)}`;
}
