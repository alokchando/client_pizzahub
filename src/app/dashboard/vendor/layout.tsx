import type { ReactNode } from "react";

import { VendorDashboardGuard } from "@/components/dashboard/vendor-dashboard-guard";

export default function VendorDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <VendorDashboardGuard>{children}</VendorDashboardGuard>;
}
