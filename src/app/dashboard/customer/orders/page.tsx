import type { Metadata } from "next";

import { CustomerOrders } from "@/components/dashboard/customer-orders";

export const metadata: Metadata = {
  title: "My Orders",
  description:
    "Track all your PizzaHub orders, view delivery details and cancel pending orders from your customer dashboard.",
};

export default function CustomerOrdersPage() {
  return <CustomerOrders />;
}
