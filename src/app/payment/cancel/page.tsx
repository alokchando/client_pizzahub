import type { Metadata } from "next";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { PaymentCancelContent } from "@/components/payment/payment-cancel";

export const metadata: Metadata = {
  title: "Checkout Cancelled",
  description:
    "Your Stripe Checkout session was cancelled and no charges were made.",
};

export default function PaymentCancelPage() {
  return (
    <ProtectedRoute allowedRoles={["vendor"]}>
      <PaymentCancelContent />
    </ProtectedRoute>
  );
}
