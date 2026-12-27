import type { UserRole } from "@/types/auth";
import type {
  SubscriptionPlanKey,
  VendorMenuItemStatus,
} from "@/types/vendor";

/** Aggregated platform counts returned by `GET /api/admin/stats`. */
export interface AdminStats {
  totalUsers: number;
  totalVendors: number;
  totalCustomers: number;
  totalMenuItems: number;
  pendingMenuItems: number;
  totalTransactions: number;
}

/** User row displayed on `/dashboard/admin/users`. */
export interface AdminUserRecord {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
  businessName: string | null;
  isBlocked: boolean;
  subscriptionPlan: SubscriptionPlanKey;
  subscriptionExpiresAt: string | null;
  createdAt: string | null;
}

/** Menu item row displayed and moderated on `/dashboard/admin/menu`. */
export interface AdminMenuItem {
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
  vendorName: string;
  vendorEmail: string | null;
  vendorPlan: SubscriptionPlanKey | null;
  createdAt: string | null;
}

/** Read-only vendor subscription payment displayed on `/dashboard/admin/transactions`. */
export interface AdminTransaction {
  id: string;
  vendorName: string;
  vendorEmail: string | null;
  plan: string;
  amount: number | null;
  currency: string;
  paymentStatus: string;
  reference: string | null;
  createdAt: string | null;
}
