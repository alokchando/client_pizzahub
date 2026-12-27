"use client";

import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  ArrowRight,
  Bike,
  Pizza,
  ShoppingBag,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface Step {
  label: string;
  title: string;
  description: string;
  icon: LucideIcon;
  tile: string;
  tileShadow: string;
}

const steps: readonly Step[] = [
  {
    label: "Step 1",
    title: "Pick your favourite",
    description:
      "Browse handcrafted pizzas, sides and drinks, then choose the slices that hit the spot.",
    icon: Pizza,
    tile: "from-pizza-red to-pizza-red-dark",
    tileShadow: "shadow-pizza-red/30",
  },
  {
    label: "Step 2",
    title: "Place your order",
    description:
      "Tell us where to deliver and check out in just a couple of quick clicks.",
    icon: ShoppingBag,
    tile: "from-pizza-orange to-[#c2410c]",
    tileShadow: "shadow-pizza-orange/30",
  },
  {
    label: "Step 3",
    title: "Delivered hot to your door",
    description:
      "Your local kitchen fires up the oven and brings it fresh to your doorstep.",
    icon: Bike,
    tile: "from-pizza-basil to-[#1e5e3e]",
    tileShadow: "shadow-pizza-basil/30",
  },
];

export function HowItWorksSection() {
  const prefersReducedMotion = useReducedMotion();

  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.6, ease: EASE_OUT },
    },
  };

  const stepsList: Variants = {
    hidden: {},
    show: {
      transition: prefersReducedMotion
        ? {}
        : { staggerChildren: 0.14, delayChildren: 0.08 },
    },
  };

  const stepReveal: Variants = {
    hidden: { opacity: 0, y: 24 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.55, ease: EASE_OUT },
    },
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="how-it-works"
        aria-labelledby="how-heading"
        className="relative scroll-mt-24 bg-background px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-24"
      >
        <div className="relative isolate mx-auto w-full max-w-6xl overflow-hidden rounded-[2.25rem] bg-pizza-charcoal px-5 py-14 text-pizza-cream shadow-2xl shadow-pizza-charcoal/20 sm:rounded-[2.75rem] sm:px-8 sm:py-16 lg:px-14 lg:py-20">
          {/* Ambient brand glows */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          >
            <div className="absolute -top-24 -left-20 size-80 rounded-full bg-pizza-red/20 blur-3xl" />
            <div className="absolute -right-24 -bottom-28 size-80 rounded-full bg-pizza-orange/15 blur-3xl" />
            <div className="absolute top-1/2 left-1/2 size-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pizza-cheese/5 blur-3xl" />
          </div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange-light/25 bg-pizza-orange/15 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange-light uppercase">
              <Sparkles className="size-3.5" aria-hidden />
              From craving to doorstep
            </span>
            <h2
              id="how-heading"
              className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-[2.6rem]"
            >
              How PizzaHub Works
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-pizza-cream/70 sm:text-lg">
              Three simple steps stand between you and a hot, fresh pizza
              delivered to your door.
            </p>
          </motion.div>

          <motion.ol
            variants={stepsList}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            className="relative mt-12 grid gap-10 lg:mt-14 lg:grid-cols-3 lg:gap-8"
          >
            {/* Dashed connector between the step badges on desktop */}
            <div
              aria-hidden
              className="pointer-events-none absolute top-8 right-[16.67%] left-[16.67%] hidden border-t-2 border-dashed border-white/15 lg:block"
            />

            {steps.map((step, index) => {
              const Icon = step.icon;

              return (
                <motion.li
                  key={step.label}
                  variants={stepReveal}
                  className="relative flex flex-col items-center text-center"
                >
                  <div
                    className={cn(
                      "relative z-10 flex size-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-xl ring-4 ring-pizza-charcoal",
                      step.tile,
                      step.tileShadow
                    )}
                  >
                    <Icon className="size-7" strokeWidth={1.8} aria-hidden />
                    <span className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-full bg-pizza-orange-light font-heading text-xs font-extrabold text-pizza-charcoal shadow-md ring-2 ring-pizza-charcoal">
                      {index + 1}
                    </span>
                  </div>

                  <span className="relative mt-5 text-[0.7rem] font-bold tracking-[0.18em] text-pizza-orange-light uppercase">
                    {step.label}
                  </span>
                  <h3 className="relative mt-2 font-heading text-xl font-bold text-white sm:text-2xl">
                    {step.title}
                  </h3>
                  <p className="relative mt-3 max-w-xs text-sm leading-relaxed text-pizza-cream/70 sm:text-base">
                    {step.description}
                  </p>
                </motion.li>
              );
            })}
          </motion.ol>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.5 }}
            className="mt-12 flex justify-center lg:mt-14"
          >
            <Button
              asChild
              size="lg"
              className="h-12 rounded-full bg-pizza-red px-7 text-base font-bold text-white shadow-lg shadow-black/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60 focus-visible:ring-offset-2 focus-visible:ring-offset-pizza-charcoal"
            >
              <Link href={routes.menu}>
                Start Your Order
                <ArrowRight
                  className="size-4.5 transition-transform duration-300 group-hover/button:translate-x-1 motion-reduce:transform-none"
                  aria-hidden
                />
              </Link>
            </Button>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
