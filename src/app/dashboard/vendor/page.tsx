import type { Metadata } from "next";

import { VendorOverview } from "@/components/dashboard/vendor-overview";

export const metadata: Metadata = {
  title: "Vendor Overview",
  description:
    "Track your menu items, order statuses and subscription plan from your PizzaHub vendor dashboard.",
};

export default function VendorDashboardPage() {
  return <VendorOverview />;
}
