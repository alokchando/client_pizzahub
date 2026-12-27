import type { Metadata } from "next";

import { VendorOrders } from "@/components/dashboard/vendor-orders";

export const metadata: Metadata = {
  title: "Incoming Orders",
  description:
    "Review incoming customer orders, delivery details and messages, and accept or reject pending requests.",
};

export default function VendorOrdersPage() {
  return <VendorOrders />;
}
