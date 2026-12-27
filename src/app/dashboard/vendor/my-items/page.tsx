import type { Metadata } from "next";

import { VendorMyItems } from "@/components/dashboard/vendor-my-items";

export const metadata: Metadata = {
  title: "My Menu Items",
  description:
    "View, filter, update and delete your PizzaHub vendor menu items and track their approval statuses.",
};

export default function VendorMyItemsPage() {
  return <VendorMyItems />;
}
