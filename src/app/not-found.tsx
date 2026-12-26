import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Home,
  Pizza,
  SearchX,
  UtensilsCrossed,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/lib/navigation";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The page you're looking for is out of the oven. Head back to PizzaHub and find something delicious.",
};

const helpfulLinks = [
  { label: "Home", href: routes.home },
  { label: "Browse Menu", href: routes.menu },
  { label: "Sign In", href: routes.signIn },
  { label: "Create an Account", href: routes.signUp },
];

export default function NotFound() {
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-6 py-16 sm:py-24">
      {/* Warm ambient background blobs */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-pizza-orange/15 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 size-56 -translate-x-1/2 rounded-full bg-pizza-cheese/20 blur-3xl" />
      </div>

      <section className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-card/80 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange uppercase shadow-sm backdrop-blur-sm">
          <SearchX className="size-3.5" aria-hidden />
          Error 404 · Lost in the sauce
        </span>

        {/* Stylized "404" with the missing slice as the middle zero */}
        <div
          aria-hidden
          className="mt-8 flex items-center justify-center gap-1 font-heading text-[6.5rem] leading-none font-extrabold tracking-tighter text-pizza-charcoal select-none sm:gap-2 sm:text-[9rem]"
        >
          <span>4</span>
          <span className="relative mx-1 inline-flex size-24 items-center justify-center rounded-full bg-pizza-red text-white shadow-xl shadow-pizza-red/30 ring-8 ring-pizza-red/10 sm:mx-2 sm:size-32">
            <Pizza
              className="size-12 -rotate-12 sm:size-16"
              strokeWidth={1.75}
            />
            <span className="absolute top-2 right-3 size-2.5 rounded-full bg-pizza-orange-light sm:top-3 sm:right-4 sm:size-3" />
          </span>
          <span>4</span>
        </div>

        <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-balance text-foreground sm:text-4xl">
          Looks like this slice went missing.
        </h1>
        <p className="mt-4 max-w-lg text-base leading-relaxed text-balance text-muted-foreground sm:text-lg">
          The page you&apos;re looking for is out of the oven — it may have been
          moved, removed, or never existed. Let&apos;s get you back to something
          delicious.
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="h-12 rounded-full px-6 text-base font-semibold shadow-lg shadow-pizza-red/20"
          >
            <Link href={routes.home}>
              <Home className="size-4.5" aria-hidden />
              Back to Home
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-12 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary"
          >
            <Link href={routes.menu}>
              <UtensilsCrossed className="size-4.5 text-pizza-orange" aria-hidden />
              Browse Menu
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>

        <div className="mt-12 w-full rounded-2xl border border-border/80 bg-card/70 px-5 py-4 shadow-sm backdrop-blur-sm">
          <p className="text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">
            Looking for something else?
          </p>
          <nav
            aria-label="Helpful links"
            className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold"
          >
            {helpfulLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-sm text-pizza-charcoal underline-offset-4 transition-colors hover:text-pizza-red hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </section>
    </main>
  );
}
