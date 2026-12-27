"use client";

import type { ReactNode } from "react";

import { RoleDashboardGuard } from "@/components/dashboard/role-dashboard-guard";

export function VendorDashboardGuard({ children }: { children: ReactNode }) {
  return (
    <RoleDashboardGuard allowedRole="vendor">{children}</RoleDashboardGuard>
  );
}
