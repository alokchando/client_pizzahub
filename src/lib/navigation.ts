import {
  ClipboardList,
  Crown,
  Home,
  LayoutDashboard,
  Plus,
  Receipt,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import { normalizeUserRole, type UserRole } from "@/types/auth";

/**
 * Central route map. Adjust paths here if pages are mounted elsewhere.
 */
export const routes = {
  home: "/",
  menu: "/menu",
  signIn: "/sign-in",
  signUp: "/sign-up",
  profileSettings: "/dashboard/profile",
  // Customer
  customerDashboard: "/dashboard/customer",
  customerOrders: "/dashboard/customer/orders",
  // Vendor
  vendorDashboard: "/dashboard/vendor",
  vendorAddItem: "/dashboard/vendor/add-item",
  vendorMyItems: "/dashboard/vendor/my-items",
  vendorIncomingOrders: "/dashboard/vendor/orders",
  vendorSubscription: "/dashboard/vendor/subscription",
  vendorMenu: "/dashboard/vendor/my-items",
  vendorOrders: "/dashboard/vendor/orders",
  // Billing
  checkout: "/dashboard/vendor/subscription",
  paymentSuccess: "/payment/success",
  paymentCancel: "/payment/cancel",
  // Admin
  adminDashboard: "/dashboard/admin",
  adminUsers: "/dashboard/admin/users",
  adminMenu: "/dashboard/admin/menu",
  adminTransactions: "/dashboard/admin/transactions",
} as const;

export interface NavLink {
  label: string;
  href: string;
  icon: LucideIcon;
}

/** Links shown to everyone. */
export const publicLinks: NavLink[] = [
  { label: "Home", href: routes.home, icon: Home },
  { label: "Browse Menu", href: routes.menu, icon: UtensilsCrossed },
];

export const authLinks = {
  signIn: { label: "Sign In", href: routes.signIn },
  signUp: { label: "Sign Up", href: routes.signUp },
} as const;

/** Primary nav links for a signed-in user, tailored to their role. */
export function getRoleLinks(role?: string | null): NavLink[] {
  const normalizedRole = normalizeUserRole(role);

  if (normalizedRole === "admin") {
    return [
      { label: "Home", href: routes.home, icon: Home },
      { label: "Dashboard", href: routes.adminDashboard, icon: LayoutDashboard },
      { label: "Users", href: routes.adminUsers, icon: Users },
      { label: "Manage Menu", href: routes.adminMenu, icon: UtensilsCrossed },
      { label: "Transactions", href: routes.adminTransactions, icon: Receipt },
    ];
  }

  if (normalizedRole === "vendor") {
    return [
      { label: "Home", href: routes.home, icon: Home },
      { label: "Dashboard", href: routes.vendorDashboard, icon: LayoutDashboard },
      { label: "My Menu", href: routes.vendorMenu, icon: UtensilsCrossed },
      { label: "Orders", href: routes.vendorOrders, icon: ClipboardList },
    ];
  }

  return [
    { label: "Home", href: routes.home, icon: Home },
    { label: "Browse Menu", href: routes.menu, icon: UtensilsCrossed },
    { label: "My Orders", href: routes.customerOrders, icon: ClipboardList },
  ];
}

/**
 * Navigation shown inside the shared dashboard sidebar, tailored to the
 * signed-in user's role. Each role starts with its own overview page.
 */
export function getDashboardLinks(role?: string | null): NavLink[] {
  const normalizedRole = normalizeUserRole(role);

  if (normalizedRole === "admin") {
    return [
      { label: "Overview", href: routes.adminDashboard, icon: LayoutDashboard },
      { label: "Users", href: routes.adminUsers, icon: Users },
      { label: "Manage Menu", href: routes.adminMenu, icon: UtensilsCrossed },
      { label: "Transactions", href: routes.adminTransactions, icon: Receipt },
    ];
  }

  if (normalizedRole === "vendor") {
    return [
      { label: "Overview", href: routes.vendorDashboard, icon: LayoutDashboard },
      { label: "Add Item", href: routes.vendorAddItem, icon: Plus },
      { label: "My Items", href: routes.vendorMyItems, icon: UtensilsCrossed },
      { label: "Orders", href: routes.vendorIncomingOrders, icon: ClipboardList },
      { label: "Subscription", href: routes.vendorSubscription, icon: Crown },
    ];
  }

  return [
    { label: "Overview", href: routes.customerDashboard, icon: LayoutDashboard },
    { label: "My Orders", href: routes.customerOrders, icon: ClipboardList },
    { label: "Browse Menu", href: routes.menu, icon: UtensilsCrossed },
  ];
}

export function getDashboardHref(role?: string | null): string {
  const normalizedRole: UserRole = normalizeUserRole(role);
  if (normalizedRole === "admin") return routes.adminDashboard;
  if (normalizedRole === "vendor") return routes.vendorDashboard;
  return routes.customerDashboard;
}

export const roleLabels: Record<UserRole, string> = {
  customer: "Customer",
  vendor: "Vendor",
  admin: "Admin",
};

/** True when `href` is the current page or an ancestor of it. */
export function isLinkActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === routes.home) return pathname === routes.home;
  return pathname === href || pathname.startsWith(`${href}/`);
}
