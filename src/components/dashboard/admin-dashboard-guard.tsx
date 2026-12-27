"use client";

import type { ReactNode } from "react";

import { RoleDashboardGuard } from "@/components/dashboard/role-dashboard-guard";

export function AdminDashboardGuard({ children }: { children: ReactNode }) {
  return (
    <RoleDashboardGuard allowedRole="admin">{children}</RoleDashboardGuard>
  );
}
