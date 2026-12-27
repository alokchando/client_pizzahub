import type { Metadata } from "next";

import { AdminUsers } from "@/components/dashboard/admin-users";

export const metadata: Metadata = {
  title: "Manage Users",
  description:
    "Search PizzaHub users, filter by role, and block or unblock accounts.",
};

export default function AdminUsersPage() {
  return <AdminUsers />;
}
