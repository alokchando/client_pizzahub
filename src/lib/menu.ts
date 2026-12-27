import { routes } from "@/lib/navigation";
import type {
  FeaturedMenuItem,
  MenuItemDetail,
  MenuItemVendor,
} from "@/types/menu";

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

export function formatCategoryLabel(value: string): string {
  return value
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/**
 * Maps the category labels used across PizzaHub (slugs, display names and
 * common variants) onto a single filter key, e.g. `classic` or `meat-lovers`.
 */
const CATEGORY_KEY_ALIASES: Record<string, string> = {
  classic: "classic",
  classics: "classic",
  "classic pizza": "classic",
  "classic pizzas": "classic",
  vegetarian: "vegetarian",
  "vegetarian pizza": "vegetarian",
  "vegetarian pizzas": "vegetarian",
  veggie: "vegetarian",
  "meat lovers": "meat-lovers",
  "meat lover": "meat-lovers",
  "meat lovers pizzas": "meat-lovers",
  "meat lovers pizza": "meat-lovers",
  specialty: "specialty",
  "specialty pizza": "specialty",
  "specialty pizzas": "specialty",
  "speciality pizzas": "specialty",
  "specialty gourmet pizzas": "specialty",
  "gourmet pizzas": "specialty",
  gourmet: "specialty",
  sides: "sides",
  side: "sides",
  "sides appetizers": "sides",
  "sides and appetizers": "sides",
  appetizers: "sides",
  appetisers: "sides",
  beverages: "beverages",
  beverage: "beverages",
  "beverages desserts": "beverages",
  "beverages and desserts": "beverages",
  drinks: "beverages",
  desserts: "beverages",
};

export function getCategoryKey(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return "menu";
  return (
    CATEGORY_KEY_ALIASES[normalized] ?? normalized.replace(/\s+/g, "-")
  );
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
    description: readText(item.description) ?? "",
    category: rawCategory ? formatCategoryLabel(rawCategory) : "Menu",
    categoryKey: rawCategory ? getCategoryKey(rawCategory) : "menu",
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
 * Normalises any supported `GET /api/menu` response into the approved,
 * display-ready items used by the public menu and featured grids.
 */
export function normalizeMenuItems(payload: unknown): FeaturedMenuItem[] {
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

/** Alias kept for the Home page's featured grid. */
export function normalizeFeaturedMenu(payload: unknown): FeaturedMenuItem[] {
  return normalizeMenuItems(payload);
}

/** Finds the item object whether the API returns it bare or wrapped. */
function extractMenuItemRecord(
  payload: unknown,
  depth = 0
): UnknownRecord | null {
  if (!isRecord(payload) || depth > 2) return null;
  if (readId(payload._id) ?? readId(payload.id)) return payload;

  for (const key of ["item", "menuItem", "data", "result"]) {
    const value = payload[key];
    if (isRecord(value)) {
      const found = extractMenuItemRecord(value, depth + 1);
      if (found) return found;
    }
  }

  return null;
}

function resolveDetailVendorId(item: UnknownRecord): string | null {
  if (isRecord(item.vendorId)) return readId(item.vendorId);

  const direct = readText(item.vendorId);
  if (direct) return direct;

  if (isRecord(item.vendor)) return readId(item.vendor);

  const vendorText = readText(item.vendor);
  if (vendorText && OBJECT_ID_RE.test(vendorText)) return vendorText;

  return null;
}

function resolveDetailVendor(item: UnknownRecord): MenuItemVendor | null {
  const source = isRecord(item.vendor)
    ? item.vendor
    : isRecord(item.vendorId)
      ? item.vendorId
      : null;

  if (!source) return null;

  const vendor: MenuItemVendor = {
    id: readId(source),
    name: readText(source.name),
    businessName:
      readText(source.businessName) ?? readText(source.business_name),
    email: readText(source.email),
    image: readText(source.image) ?? readText(source.imageUrl),
  };

  if (
    !vendor.id &&
    !vendor.name &&
    !vendor.businessName &&
    !vendor.email &&
    !vendor.image
  ) {
    return null;
  }

  return vendor;
}

/**
 * Normalises the `GET /api/menu/:id` response into the full detail model used
 * by the private menu item page.
 */
export function normalizeMenuItemDetail(
  payload: unknown
): MenuItemDetail | null {
  const item = extractMenuItemRecord(payload);
  if (!item) return null;

  const id = readId(item._id) ?? readId(item.id);
  if (!id) return null;

  const rawCategory = readText(item.category) ?? readText(item.categoryName);

  return {
    id,
    name: readText(item.name) ?? readText(item.itemName) ?? "Untitled menu item",
    description: readText(item.description) ?? "",
    category: rawCategory ? formatCategoryLabel(rawCategory) : "Menu",
    categoryKey: rawCategory ? getCategoryKey(rawCategory) : "menu",
    price: readPrice(item.price),
    location: readText(item.location) ?? "Location unavailable",
    vendorName: resolveVendorName(item),
    image:
      readText(item.image) ??
      readText(item.imageUrl) ??
      readText(item.imageURL),
    status: readText(item.status)?.toLowerCase() ?? null,
    featured: item.featured === true,
    vendorId: resolveDetailVendorId(item),
    vendor: resolveDetailVendor(item),
  };
}

/** Formats a menu price as USD, e.g. `$14.99`. */
export function formatMenuPrice(price: number | null): string {
  return price === null ? "Price unavailable" : usdFormatter.format(price);
}

/** Public details page for a menu item. */
export function getMenuItemHref(id: string): string {
  return `${routes.menu}/${encodeURIComponent(id)}`;
}
