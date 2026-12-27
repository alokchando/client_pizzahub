export type SubscriptionPlanKey = "free" | "premium";

export type VendorMenuItemStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "inactive"
  | "unknown";

/** Display-ready vendor menu item summary used by the vendor overview. */
export interface VendorMenuItemSummary {
  id: string;
  name: string;
  status: string | null;
  /** True when the item is approved/active and visible on the public menu. */
  active: boolean;
}

/** Full vendor-owned menu item displayed and managed on `/dashboard/vendor/my-items`. */
export interface VendorMenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryKey: string;
  price: number | null;
  location: string;
  image: string | null;
  status: VendorMenuItemStatus;
  rawStatus: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  active: boolean;
}

/** Payload accepted by `POST /api/vendor/menu`. */
export interface CreateMenuItemInput {
  name: string;
  category: string;
  description: string;
  price: number;
  location: string;
  image: string;
}

/** Payload sent to `PATCH /api/vendor/menu/:id`. */
export interface UpdateMenuItemInput {
  name: string;
  category: string;
  description: string;
  price: number;
  location: string;
  image?: string;
}
