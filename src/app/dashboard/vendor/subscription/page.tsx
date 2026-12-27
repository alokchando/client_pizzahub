import type { Metadata } from "next";

import { VendorSubscription } from "@/components/dashboard/vendor-subscription";

export const metadata: Metadata = {
  title: "Subscription & Plans",
  description:
    "Compare PizzaHub's Free and Premium vendor plans and upgrade securely via Stripe Checkout.",
};

export default function VendorSubscriptionPage() {
  return <VendorSubscription />;
}
