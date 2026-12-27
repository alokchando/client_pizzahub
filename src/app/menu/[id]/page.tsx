import type { Metadata } from "next";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { MenuItemDetailView } from "@/components/menu/menu-item-detail";

export const metadata: Metadata = {
  title: "Menu Item",
  description:
    "View dish details from approved PizzaHub kitchens and place an order for delivery.",
};

interface MenuItemPageProps {
  params: Promise<{ id: string }>;
}

export default async function MenuItemPage({ params }: MenuItemPageProps) {
  const { id } = await params;

  return (
    <ProtectedRoute>
      <MenuItemDetailView id={id} />
    </ProtectedRoute>
  );
}
