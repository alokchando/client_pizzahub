import type { Metadata } from "next";

import { MenuCataloguePage } from "@/components/menu/menu-catalogue";

export const metadata: Metadata = {
  title: "Browse Menu",
  description:
    "Explore freshly baked pizzas, sides and drinks from approved PizzaHub kitchens. Search by name, filter by category or location, and sort by price.",
};

export default function MenuPage() {
  return <MenuCataloguePage />;
}
