import type {
  CustomerOrder,
  CustomerOrderVendor,
  OrderStatus,
  VendorOrder,
} from "@/types/order";

const FALLBACK_VENDOR_NAME = "PizzaHub Vendor";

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

const KNOWN_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending",
  "accepted",
  "rejected",
  "cancelled",
  "delivered",
  "completed",
];

/** Presentation metadata shared by status badges, stat cards and the chart. */
export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; badgeClass: string }
> = {
  pending: {
    label: "Pending",
    color: "#f57c00",
    badgeClass: "border-pizza-orange/30 bg-pizza-orange/10 text-[#b45309]",
  },
  accepted: {
    label: "Accepted",
    color: "#2f855a",
    badgeClass: "border-pizza-basil/30 bg-pizza-basil/10 text-[#276749]",
  },
  rejected: {
    label: "Rejected",
    color: "#d32f2f",
    badgeClass: "border-destructive/25 bg-destructive/10 text-destructive",
  },
  cancelled: {
    label: "Cancelled",
    color: "#9ca3af",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
  delivered: {
    label: "Delivered",
    color: "#0284c7",
    badgeClass: "border-sky-500/25 bg-sky-500/10 text-sky-700",
  },
  completed: {
    label: "Completed",
    color: "#0369a1",
    badgeClass: "border-sky-500/25 bg-sky-500/10 text-sky-700",
  },
  unknown: {
    label: "Unknown",
    color: "#9ca3af",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
};

const CHART_STATUS_ORDER: readonly OrderStatus[] = [
  "pending",
  "accepted",
  "rejected",
  "cancelled",
  "delivered",
  "completed",
  "unknown",
];

export function normalizeOrderStatus(value: unknown): OrderStatus {
  const raw = readText(value)?.toLowerCase();
  if (!raw) return "unknown";
  if (raw === "canceled") return "cancelled";
  if ((KNOWN_ORDER_STATUSES as readonly string[]).includes(raw)) {
    return raw as OrderStatus;
  }
  return "unknown";
}

export function getOrderStatusLabel(
  status: OrderStatus,
  rawStatus?: string | null
): string {
  if (status !== "unknown") return ORDER_STATUS_META[status].label;

  const raw = readText(rawStatus);
  if (!raw) return ORDER_STATUS_META.unknown.label;

  return raw
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

/**
 * Finds the order array in the common API response envelopes.
 * Shared by the customer and vendor order normalisers.
 */
export function extractRawOrders(payload: unknown, depth = 0): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!isRecord(payload) || depth > 2) return [];

  for (const key of ["orders", "data", "results"]) {
    const value = payload[key];
    if (Array.isArray(value)) return value;
    if (isRecord(value)) {
      const nested = extractRawOrders(value, depth + 1);
      if (nested.length > 0) return nested;
    }
  }

  return [];
}

function resolveOrderVendor(order: UnknownRecord): CustomerOrderVendor | null {
  const source = isRecord(order.vendor)
    ? order.vendor
    : isRecord(order.vendorId)
      ? order.vendorId
      : null;

  if (!source) return null;

  const vendor: CustomerOrderVendor = {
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

function resolveVendorId(order: UnknownRecord): string | null {
  if (isRecord(order.vendorId)) return readId(order.vendorId);
  if (isRecord(order.vendor)) return readId(order.vendor);
  return readText(order.vendorId) ?? readText(order.vendor) ?? null;
}

function resolveVendorName(
  order: UnknownRecord,
  vendor: CustomerOrderVendor | null
): string {
  return (
    vendor?.businessName ??
    vendor?.name ??
    readText(order.vendorName) ??
    readText(order.businessName) ??
    FALLBACK_VENDOR_NAME
  );
}

/**
 * Normalises any supported `GET /api/orders/customer` response into the
 * display-ready orders used by the customer dashboard pages.
 */
export function normalizeCustomerOrders(payload: unknown): CustomerOrder[] {
  const seen = new Set<string>();
  const orders: CustomerOrder[] = [];

  for (const raw of extractRawOrders(payload)) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const item = isRecord(raw.item) ? raw.item : null;
    const vendor = resolveOrderVendor(raw);
    const rawStatus = readText(raw.status) ?? "";

    orders.push({
      id,
      itemId: readId(raw.itemId) ?? readId(item),
      itemName:
        readText(raw.itemName) ??
        readText(item?.name) ??
        readText(item?.itemName) ??
        "Menu item",
      itemImage:
        readText(raw.image) ??
        readText(raw.imageUrl) ??
        readText(item?.image) ??
        readText(item?.imageUrl) ??
        readText(item?.imageURL),
      itemPrice: readPrice(raw.price) ?? readPrice(item?.price),
      vendorId: resolveVendorId(raw),
      vendor,
      vendorName: resolveVendorName(raw, vendor),
      deliveryDate: readText(raw.deliveryDate) ?? "",
      deliveryAddress: readText(raw.deliveryAddress) ?? "Address unavailable",
      specialInstructions:
        readText(raw.message) ?? readText(raw.specialInstructions) ?? "",
      status: normalizeOrderStatus(raw.status),
      rawStatus,
      createdAt: readText(raw.createdAt),
    });
  }

  return orders;
}

/**
 * Normalises any supported `GET /api/orders/vendor` response into the
 * display-ready order records used by the vendor dashboard.
 */
export function normalizeVendorOrders(payload: unknown): VendorOrder[] {
  const seen = new Set<string>();
  const orders: VendorOrder[] = [];

  for (const raw of extractRawOrders(payload)) {
    if (!isRecord(raw)) continue;

    const id = readId(raw._id) ?? readId(raw.id);
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const item = isRecord(raw.item)
      ? raw.item
      : isRecord(raw.itemId)
        ? raw.itemId
        : null;
    const customer = isRecord(raw.customer)
      ? raw.customer
      : isRecord(raw.customerId)
        ? raw.customerId
        : null;
    const rawStatus = readText(raw.status) ?? "";

    const customerEmail =
      readText(raw.customerEmail) ?? readText(customer?.email) ?? "";
    const customerName =
      readText(raw.customerName) ??
      readText(customer?.name) ??
      (customerEmail ? customerEmail.split("@")[0] : "") ??
      "Customer";

    orders.push({
      id,
      itemId: readId(raw.itemId) ?? readId(item),
      itemName:
        readText(raw.itemName) ??
        readText(item?.name) ??
        readText(item?.itemName) ??
        "Menu item",
      itemImage:
        readText(raw.itemImage) ??
        readText(raw.image) ??
        readText(raw.imageUrl) ??
        readText(item?.image) ??
        readText(item?.imageUrl) ??
        readText(item?.imageURL),
      itemPrice: readPrice(raw.itemPrice) ?? readPrice(raw.price) ?? readPrice(item?.price),
      customerName: customerName || "Customer",
      customerEmail,
      customerImage:
        readText(raw.customerImage) ??
        readText(customer?.image) ??
        readText(customer?.imageUrl),
      deliveryDate: readText(raw.deliveryDate) ?? "",
      deliveryAddress: readText(raw.deliveryAddress) ?? "Address unavailable",
      message: readText(raw.message) ?? readText(raw.specialInstructions) ?? "",
      status: normalizeOrderStatus(raw.status),
      rawStatus,
      createdAt: readText(raw.createdAt),
    });
  }

  return orders;
}

export interface OrderStatusCounts {
  total: number;
  pending: number;
  accepted: number;
  rejected: number;
  cancelled: number;
  delivered: number;
  completed: number;
  unknown: number;
}

export function getOrderStatusCounts(
  orders: readonly { status: OrderStatus }[]
): OrderStatusCounts {
  const counts: OrderStatusCounts = {
    total: orders.length,
    pending: 0,
    accepted: 0,
    rejected: 0,
    cancelled: 0,
    delivered: 0,
    completed: 0,
    unknown: 0,
  };

  for (const order of orders) {
    counts[order.status] += 1;
  }

  return counts;
}

export interface OrderChartDatum {
  status: OrderStatus;
  name: string;
  value: number;
  color: string;
}

/** Status breakdown data for the Recharts order status charts. */
export function getOrderChartData(
  orders: readonly { status: OrderStatus }[]
): OrderChartDatum[] {
  const counts = getOrderStatusCounts(orders);

  return CHART_STATUS_ORDER.map((status) => ({
    status,
    name: status === "unknown" ? "Other" : ORDER_STATUS_META[status].label,
    value: counts[status],
    color: ORDER_STATUS_META[status].color,
  })).filter((datum) => datum.value > 0);
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Formats a delivery date without shifting date-only values across timezones. */
export function formatDeliveryDate(value: string | null | undefined): string {
  const raw = readText(value);
  if (!raw) return "Date not set";

  const dateOnly = DATE_ONLY_RE.test(raw);
  const date = new Date(dateOnly ? `${raw}T00:00:00Z` : raw);
  if (Number.isNaN(date.getTime())) return raw;

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(dateOnly ? { timeZone: "UTC" } : {}),
  }).format(date);
}

/** Formats the moment an order was placed (blank when unavailable). */
export function formatOrderPlacedDate(
  value: string | null | undefined
): string {
  const raw = readText(value);
  if (!raw) return "";

  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/** Short human-friendly order reference, e.g. `#A1B2C3` for ObjectIds. */
export function getShortOrderId(id: string): string {
  const trimmed = id.trim();
  return `#${(trimmed.length > 6 ? trimmed.slice(-6) : trimmed).toUpperCase()}`;
}
