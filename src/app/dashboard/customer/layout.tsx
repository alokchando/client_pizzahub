import type { ReactNode } from "react";

import { CustomerDashboardGuard } from "@/components/dashboard/customer-dashboard-guard";

export default function CustomerDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <CustomerDashboardGuard>{children}</CustomerDashboardGuard>;
}
