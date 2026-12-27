"use client";

import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  Flame,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Timer,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface Reason {
  icon: LucideIcon;
  title: string;
  description: string;
  iconClass: string;
}

const reasons: readonly Reason[] = [
  {
    icon: Flame,
    title: "Stone-baked freshness",
    description:
      "Dough made fresh daily and baked at 450°C for a golden, blistered crust every single time.",
    iconClass: "bg-pizza-red/10 text-pizza-red ring-pizza-red/15",
  },
  {
    icon: Timer,
    title: "30-minute delivery",
    description:
      "Piping hot from the oven to your door in 30 minutes or less — or your next pizza is on us.",
    iconClass: "bg-pizza-orange/10 text-pizza-orange ring-pizza-orange/20",
  },
  {
    icon: ShieldCheck,
    title: "Vetted local kitchens",
    description:
      "Every vendor is checked and every dish is reviewed before it earns a spot on the menu.",
    iconClass: "bg-pizza-basil/10 text-pizza-basil ring-pizza-basil/20",
  },
  {
    icon: HeartHandshake,
    title: "A slice for everyone",
    description:
      "From timeless classics to bold gourmet creations, there is always something to satisfy your craving.",
    iconClass: "bg-pizza-crust/10 text-pizza-crust ring-pizza-crust/20",
  },
];

export function WhyChooseSection() {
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

  const grid: Variants = {
    hidden: {},
    show: {
      transition: prefersReducedMotion
        ? {}
        : { staggerChildren: 0.09, delayChildren: 0.05 },
    },
  };

  const card: Variants = {
    hidden: { opacity: 0, y: 22 },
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
        id="why-pizzahub"
        aria-labelledby="why-heading"
        className="relative isolate scroll-mt-24 overflow-hidden bg-background"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute top-10 -left-24 size-80 rounded-full bg-pizza-orange/10 blur-3xl" />
          <div className="absolute -right-20 bottom-0 size-80 rounded-full bg-pizza-red/10 blur-3xl" />
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            className="mx-auto max-w-2xl text-center"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-red uppercase">
              <Sparkles className="size-3.5 text-pizza-orange" aria-hidden />
              The PizzaHub difference
            </span>
            <h2
              id="why-heading"
              className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-balance text-pizza-charcoal sm:text-4xl lg:text-[2.6rem]"
            >
              Why Choose <span className="text-pizza-red">PizzaHub?</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              More than great pizza — every order is built on freshness, speed
              and local kitchens you can count on.
            </p>
          </motion.div>

          <motion.ul
            variants={grid}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-12 grid auto-rows-fr gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4 lg:gap-6"
          >
            {reasons.map((reason, index) => {
              const Icon = reason.icon;

              return (
                <motion.li
                  key={reason.title}
                  variants={card}
                  className="h-full"
                >
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card p-6 shadow-sm shadow-pizza-charcoal/5 transition-all duration-300 ease-out hover:-translate-y-1.5 hover:border-pizza-orange/35 hover:shadow-xl hover:shadow-pizza-charcoal/10 motion-reduce:transform-none motion-reduce:transition-none">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-pizza-orange/5 blur-2xl transition-colors duration-300 group-hover:bg-pizza-orange/10"
                    />

                    <div className="relative flex items-center justify-between gap-3">
                      <span
                        className={cn(
                          "flex size-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset transition-transform duration-300 ease-out motion-safe:group-hover:scale-105",
                          reason.iconClass
                        )}
                      >
                        <Icon
                          className="size-6"
                          strokeWidth={1.9}
                          aria-hidden
                        />
                      </span>
                      <span
                        aria-hidden
                        className="font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal/10 transition-colors duration-300 group-hover:text-pizza-orange/25"
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <h3 className="relative mt-5 font-heading text-lg font-bold tracking-tight text-pizza-charcoal">
                      {reason.title}
                    </h3>
                    <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
                      {reason.description}
                    </p>
                  </article>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      </section>
    </MotionConfig>
  );
}
