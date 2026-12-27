export interface MenuVendor {
  _id?: string;
  id?: string;
  name?: string | null;
  businessName?: string | null;
  email?: string | null;
  image?: string | null;
}

/** Public vendor profile attached to a single menu item. */
export interface MenuItemVendor {
  id: string | null;
  name: string | null;
  businessName: string | null;
  email: string | null;
  image: string | null;
}

/**
 * Menu item as returned by `GET /api/menu` (JSON).
 *
 * `vendor` is attached by the API so public cards can show the kitchen's name.
 * Older payloads may only include `vendorId`, or may nest a name at the top
 * level, so those variants are accepted too.
 */
export interface ApiMenuItem {
  _id?: string;
  id?: string;
  name?: string | null;
  itemName?: string | null;
  description?: string | null;
  category?: string | null;
  price?: number | string | null;
  location?: string | null;
  image?: string | null;
  imageUrl?: string | null;
  status?: string | null;
  featured?: boolean;
  vendorId?: string | MenuVendor | null;
  vendor?: MenuVendor | string | null;
  vendorName?: string | null;
  vendor_name?: string | null;
  businessName?: string | null;
  business_name?: string | null;
  vendorBusinessName?: string | null;
}

/** A normalised, display-ready menu item. */
export interface FeaturedMenuItem {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryKey: string;
  price: number | null;
  location: string;
  vendorName: string;
  image: string | null;
}

/** Full menu item payload returned by `GET /api/menu/:id`. */
export interface MenuItemDetail extends FeaturedMenuItem {
  status: string | null;
  featured: boolean;
  /** Raw vendor user id — used to stop vendors ordering their own dishes. */
  vendorId: string | null;
  vendor: MenuItemVendor | null;
}
