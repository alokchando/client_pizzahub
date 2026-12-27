export type OrderStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "delivered"
  | "completed"
  | "unknown";

/** Public vendor profile attached to a customer's order. */
export interface CustomerOrderVendor {
  id: string | null;
  name: string | null;
  businessName: string | null;
  email: string | null;
  image: string | null;
}

/** Display-ready order returned by `GET /api/orders/customer`. */
export interface CustomerOrder {
  id: string;
  itemId: string | null;
  itemName: string;
  itemImage: string | null;
  itemPrice: number | null;
  vendorId: string | null;
  vendor: CustomerOrderVendor | null;
  vendorName: string;
  deliveryDate: string;
  deliveryAddress: string;
  specialInstructions: string;
  status: OrderStatus;
  rawStatus: string;
  createdAt: string | null;
}

/**
 * Display-ready order returned by `GET /api/orders/vendor`.
 * Vendor orders are not populated with the menu item document, so the
 * denormalised fields stored on the order are used instead.
 */
export interface VendorOrder {
  id: string;
  itemName: string;
  customerEmail: string;
  deliveryDate: string;
  status: OrderStatus;
  rawStatus: string;
  createdAt: string | null;
}
