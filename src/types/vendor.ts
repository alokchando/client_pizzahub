export type SubscriptionPlanKey = "free" | "premium";

/** Display-ready vendor menu item summary used by the vendor overview. */
export interface VendorMenuItemSummary {
  id: string;
  name: string;
  status: string | null;
  /** True when the item is approved/active and visible on the public menu. */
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
