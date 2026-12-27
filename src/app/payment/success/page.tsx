import { Suspense } from "react";
import type { Metadata } from "next";

import { ProtectedRoute } from "@/components/auth/protected-route";
import { PaymentSuccessContent } from "@/components/payment/payment-success";
import { Card } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

export const metadata: Metadata = {
  title: "Payment Success",
  description:
    "Check your PizzaHub vendor subscription status after completing Stripe Checkout.",
};

function PaymentSuccessFallback() {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
      <Card className="w-full max-w-md items-center rounded-3xl border border-border/80 bg-card px-6 py-12 text-center shadow-xl shadow-pizza-charcoal/[0.06] ring-0">
        <LoadingSpinner
          size="lg"
          showLabel
          label="Loading payment confirmation…"
        />
      </Card>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <ProtectedRoute allowedRoles={["vendor"]}>
      <Suspense fallback={<PaymentSuccessFallback />}>
        <PaymentSuccessContent />
      </Suspense>
    </ProtectedRoute>
  );
}
