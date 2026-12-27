import type { Metadata } from "next";

import { AdminOverview } from "@/components/dashboard/admin-overview";

export const metadata: Metadata = {
  title: "Admin Overview",
  description:
    "Monitor PizzaHub platform statistics across users, vendors, menu items and transactions.",
};

export default function AdminDashboardPage() {
  return <AdminOverview />;
}
