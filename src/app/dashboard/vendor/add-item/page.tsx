import type { Metadata } from "next";

import { VendorAddItemForm } from "@/components/dashboard/vendor-add-item-form";

export const metadata: Metadata = {
  title: "Add Menu Item",
  description:
    "Add a new dish to your PizzaHub vendor menu with pricing, category, description, location and an item photo.",
};

export default function VendorAddItemPage() {
  return <VendorAddItemForm />;
}
