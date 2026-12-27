"use client";

import Image from "next/image";
import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { ArrowRight, Clock, Flame, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { routes } from "@/lib/navigation";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const highlights = [
  { icon: Clock, label: "30-minute delivery" },
  { icon: Flame, label: "Stone-baked at 450°C" },
  { icon: Star, label: "Rated 4.9/5 by 2,000+ foodies" },
];

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  const container: Variants = {
    hidden: {},
    show: {
      transition: prefersReducedMotion
        ? {}
        : { staggerChildren: 0.1, delayChildren: 0.12 },
    },
  };

  const fadeUp: Variants = {
    hidden: { opacity: 0, y: 28 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.65, ease: EASE_OUT },
    },
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="hero-heading"
        className="relative isolate flex w-full overflow-hidden bg-pizza-charcoal text-pizza-cream"
      >
        {/* Full-bleed pizza background */}
        <motion.div
          aria-hidden
          className="absolute inset-0 -z-20"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={
            prefersReducedMotion
              ? { duration: 0 }
              : { duration: 1.6, ease: EASE_OUT }
          }
        >
          <Image
            src="/images/hero-pizza.jpg"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-[72%_45%] lg:object-center"
          />
        </motion.div>

        {/* Warm glow + readability overlays */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-28 -left-24 -z-10 size-96 rounded-full bg-pizza-red/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-pizza-charcoal/55 lg:bg-pizza-charcoal/15"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-pizza-charcoal via-pizza-charcoal/85 to-pizza-charcoal/30 lg:via-pizza-charcoal/80 lg:to-pizza-charcoal/0"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-t from-pizza-charcoal via-pizza-charcoal/5 to-pizza-charcoal/35 lg:via-transparent lg:to-transparent"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col justify-center px-4 py-16 sm:px-6 sm:py-20 lg:min-h-[41rem] lg:py-24 xl:min-h-[44rem]">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="max-w-2xl"
          >
            <motion.p
              variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-pizza-orange-light uppercase shadow-sm backdrop-blur-sm sm:text-xs"
            >
              <Flame className="size-3.5" aria-hidden />
              Fresh out of the oven
            </motion.p>

            <motion.h1
              id="hero-heading"
              variants={fadeUp}
              className="mt-5 font-heading text-[2.35rem] leading-[1.07] font-extrabold tracking-tight text-balance text-white [text-shadow:0_3px_22px_rgba(0,0,0,0.45)] sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              Hot &amp; <span className="text-pizza-orange-light">Fresh Pizza</span>{" "}
              Delivered to Your Door
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="mt-6 max-w-xl text-base leading-relaxed text-pizza-cream/85 [text-shadow:0_1px_12px_rgba(0,0,0,0.35)] sm:text-lg"
            >
              Hand-tossed dough, stone-baked crust and melty mozzarella — crafted
              to order and delivered piping hot to your door in 30 minutes or
              less.
            </motion.p>

            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-wrap items-center gap-4 sm:mt-9"
            >
              <Button
                asChild
                size="lg"
                className="h-13 rounded-full bg-pizza-red px-7 text-base font-bold text-white shadow-xl shadow-black/30 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/70 focus-visible:ring-offset-2 focus-visible:ring-offset-pizza-charcoal"
              >
                <Link href={routes.menu}>
                  Explore Pizza Menu
                  <ArrowRight
                    className="size-4.5 transition-transform duration-300 group-hover/button:translate-x-1"
                    aria-hidden
                  />
                </Link>
              </Button>
            </motion.div>

            <motion.ul
              variants={fadeUp}
              aria-label="Why order from PizzaHub"
              className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium text-pizza-cream/85"
            >
              {highlights.map(({ icon: Icon, label }) => (
                <li key={label} className="flex items-center gap-2">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-pizza-orange-light ring-1 ring-white/10">
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  {label}
                </li>
              ))}
            </motion.ul>
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
