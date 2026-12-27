import type { Metadata } from "next";

import { AdminTransactions } from "@/components/dashboard/admin-transactions";

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "Read-only ledger of PizzaHub vendor subscription payments.",
};

export default function AdminTransactionsPage() {
  return <AdminTransactions />;
}
