"use client";

import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { ArrowRight, ArrowUpRight, UtensilsCrossed } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { getCategoryHref, pizzaCategories } from "@/lib/categories";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function CategoriesSection() {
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
        : { staggerChildren: 0.08, delayChildren: 0.05 },
    },
  };

  const card: Variants = {
    hidden: { opacity: 0, y: 28 },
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
        id="categories"
        aria-labelledby="categories-heading"
        className="relative isolate scroll-mt-24 overflow-hidden bg-background"
      >
        {/* Warm ambient blobs */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-24 -right-24 size-96 rounded-full bg-pizza-orange/10 blur-3xl" />
          <div className="absolute -bottom-32 -left-24 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:py-24">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="max-w-2xl"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-red uppercase">
                <UtensilsCrossed className="size-3.5 text-pizza-orange" aria-hidden />
                Find your flavour
              </span>
              <h2
                id="categories-heading"
                className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-balance text-pizza-charcoal sm:text-4xl lg:text-[2.6rem]"
              >
                Pizza Categories
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                From timeless classics to sweet finishers, pick a craving and
                jump straight into the good stuff.
              </p>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="shrink-0"
            >
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 w-full gap-2 rounded-full border-pizza-orange/25 bg-card px-6 text-base font-semibold text-pizza-charcoal shadow-sm shadow-pizza-charcoal/5 hover:border-pizza-orange/40 hover:bg-pizza-orange/10 sm:w-auto"
              >
                <Link href={routes.menu}>
                  View Full Menu
                  <ArrowRight className="size-4.5 text-pizza-orange" aria-hidden />
                </Link>
              </Button>
            </motion.div>
          </div>

          <motion.ul
            variants={grid}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.1 }}
            className="mt-10 grid gap-5 sm:grid-cols-2 lg:mt-14 lg:grid-cols-3 lg:gap-6"
          >
            {pizzaCategories.map((category) => {
              const Icon = category.icon;
              const theme = category.theme;

              return (
                <motion.li
                  key={category.slug}
                  variants={card}
                  className="h-full"
                >
                  <Link
                    href={getCategoryHref(category.slug)}
                    className="group block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <Card
                      className={cn(
                        "relative h-full gap-0 rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/5 ring-0 transition-all duration-300 ease-out group-hover:shadow-xl motion-safe:group-hover:-translate-y-1.5 [--card-spacing:1.5rem]",
                        theme.hoverBorder,
                        theme.hoverShadow
                      )}
                    >
                      <CardContent className="relative flex h-full flex-col">
                        {/* Tinted watermark */}
                        <span
                          aria-hidden
                          className={cn(
                            "pointer-events-none absolute -top-5 -right-4 flex size-32 items-center justify-center rounded-full opacity-[0.07] transition-transform duration-500 ease-out motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110",
                            theme.watermark
                          )}
                        >
                          <Icon className="size-28" strokeWidth={1.25} />
                        </span>

                        <div className="relative flex items-start justify-between gap-4">
                          <span
                            className={cn(
                              "flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg transition-transform duration-300 ease-out motion-safe:group-hover:scale-105",
                              theme.tile,
                              theme.tileShadow
                            )}
                          >
                            <Icon className="size-7" strokeWidth={1.9} aria-hidden />
                          </span>

                          <span
                            aria-hidden
                            className={cn(
                              "flex size-9 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground transition-colors duration-300 group-hover:border-transparent group-hover:text-white",
                              theme.arrowHover
                            )}
                          >
                            <ArrowUpRight className="size-4 transition-transform duration-300 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
                          </span>
                        </div>

                        <div className="relative mt-5 flex-1">
                          <h3 className="font-heading text-xl font-bold tracking-tight text-pizza-charcoal">
                            {category.label}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            {category.description}
                          </p>
                        </div>

                        <span
                          className={cn(
                            "relative mt-5 inline-flex items-center gap-1.5 text-sm font-bold",
                            theme.accentText
                          )}
                        >
                          Explore category
                          <ArrowRight
                            className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1"
                            aria-hidden
                          />
                        </span>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      </section>
    </MotionConfig>
  );
}
