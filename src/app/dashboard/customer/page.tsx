import type { Metadata } from "next";

import { CustomerOverview } from "@/components/dashboard/customer-overview";

export const metadata: Metadata = {
  title: "Overview",
  description:
    "View your order statistics and status breakdown from your PizzaHub customer dashboard.",
};

export default function CustomerDashboardPage() {
  return <CustomerOverview />;
}
