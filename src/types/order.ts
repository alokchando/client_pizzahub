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
 * Supports both populated (`customer` / `item`) and denormalised order fields.
 */
export interface VendorOrder {
  id: string;
  itemId: string | null;
  itemName: string;
  itemImage: string | null;
  itemPrice: number | null;
  customerName: string;
  customerEmail: string;
  customerImage: string | null;
  deliveryDate: string;
  deliveryAddress: string;
  message: string;
  status: OrderStatus;
  rawStatus: string;
  createdAt: string | null;
}
