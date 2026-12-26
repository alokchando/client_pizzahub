import type { Metadata } from "next";

import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create Account",
  description:
    "Create your PizzaHub account to order hot, fresh pizza or manage your own pizzeria from a vendor dashboard.",
};

export default function SignUpPage() {
  return <SignUpForm />;
}
