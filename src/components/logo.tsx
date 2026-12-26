import Link from "next/link";
import { Pizza } from "lucide-react";

import { cn } from "@/lib/utils";

interface LogoProps {
  href?: string;
  /** Use the light wordmark for dark backgrounds (e.g. the footer). */
  onDark?: boolean;
  className?: string;
}

export function Logo({ href = "/", onDark = false, className }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="PizzaHub — home"
      className={cn(
        "group inline-flex shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2",
        onDark ? "focus-visible:ring-offset-pizza-charcoal" : "focus-visible:ring-offset-background",
        className
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-pizza-red text-white shadow-md shadow-pizza-red/30 transition-transform duration-200 group-hover:-rotate-12">
        <Pizza className="size-5" aria-hidden />
      </span>
      <span
        className={cn(
          "font-heading text-2xl leading-none font-extrabold tracking-tight",
          onDark ? "text-pizza-cream" : "text-foreground"
        )}
      >
        Pizza
        <span className={onDark ? "text-pizza-orange-light" : "text-pizza-red"}>Hub</span>
      </span>
    </Link>
  );
}
