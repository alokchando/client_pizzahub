import type { ReactNode } from "react";

import { AdminDashboardGuard } from "@/components/dashboard/admin-dashboard-guard";

export default function AdminDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <AdminDashboardGuard>{children}</AdminDashboardGuard>;
}
