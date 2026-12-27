import type { Metadata } from "next";

import { AdminMenu } from "@/components/dashboard/admin-menu";

export const metadata: Metadata = {
  title: "Manage Menu Items",
  description:
    "Review, approve, reject, deactivate or delete vendor menu items across PizzaHub.",
};

export default function AdminMenuPage() {
  return <AdminMenu />;
}
