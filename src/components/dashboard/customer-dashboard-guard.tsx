"use client";

import type { ReactNode } from "react";

import { RoleDashboardGuard } from "@/components/dashboard/role-dashboard-guard";

export function CustomerDashboardGuard({ children }: { children: ReactNode }) {
  return (
    <RoleDashboardGuard allowedRole="customer">{children}</RoleDashboardGuard>
  );
}
