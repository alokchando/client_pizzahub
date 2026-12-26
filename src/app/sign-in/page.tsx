import type { Metadata } from "next";

import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign In",
  description:
    "Sign in to your PizzaHub account to order hot, fresh pizza or manage your kitchen from your role-based dashboard.",
};

export default function SignInPage() {
  return <SignInForm />;
}
