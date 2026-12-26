"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Flame,
  Leaf,
  Pizza,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const container: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.1, delayChildren: 0.05 },
  },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: "easeOut" },
  },
};

const features = [
  {
    icon: Flame,
    title: "Stone-baked perfection",
    description:
      "Blistered crusts baked at 450°C in our traditional stone oven for that unmistakable char.",
  },
  {
    icon: Truck,
    title: "30-minute delivery",
    description:
      "Piping hot at your door, or your next pizza is on us. Track every slice from oven to doorstep.",
  },
  {
    icon: Leaf,
    title: "Fresh ingredients",
    description:
      "Daily-made dough, locally sourced produce, and 100% mozzarella. Nothing frozen, ever.",
  },
];

const stack = [
  "Next.js App Router",
  "Tailwind CSS v4",
  "shadcn/ui",
  "Framer Motion",
  "Lucide React",
  "Sonner",
];

const palette = [
  { name: "Pizza Red", hex: "#D32F2F", swatch: "bg-pizza-red", onSwatch: "text-white" },
  { name: "Orange", hex: "#F57C00", swatch: "bg-pizza-orange", onSwatch: "text-white" },
  { name: "Cream", hex: "#FFF8F0", swatch: "bg-pizza-cream", onSwatch: "text-pizza-charcoal" },
  { name: "Charcoal", hex: "#1F2937", swatch: "bg-pizza-charcoal", onSwatch: "text-white" },
];

function orderToast() {
  toast.success("Your order is in the oven!", {
    description: "A hot Margherita will be at your door in about 25 minutes.",
  });
}

export default function Home() {
  const prefersReducedMotion = useReducedMotion();
  const float = (delay = 0) =>
    prefersReducedMotion
      ? undefined
      : {
          y: [0, -10, 0],
          transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const, delay },
        };

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden">
      {/* Warm ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-32 -z-10 size-[28rem] rounded-full bg-pizza-orange/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 -left-40 -z-10 size-[24rem] rounded-full bg-pizza-red/10 blur-3xl"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <a href="#" className="flex items-center gap-2.5" aria-label="PizzaHub home">
          <span className="flex size-10 items-center justify-center rounded-full bg-pizza-red text-white shadow-md shadow-pizza-red/30">
            <Pizza className="size-5" aria-hidden />
          </span>
          <span className="font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal">
            Pizza<span className="text-pizza-red">Hub</span>
          </span>
        </a>

        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <a href="#features" className="transition-colors hover:text-foreground">
            Why PizzaHub
          </a>
          <a href="#foundation" className="transition-colors hover:text-foreground">
            Project setup
          </a>
        </nav>

        <Button
          size="lg"
          className="h-11 gap-2 rounded-full px-5 font-semibold shadow-lg shadow-pizza-red/20"
          onClick={orderToast}
        >
          <ShoppingBag className="size-4" aria-hidden />
          Order now
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6">
        {/* Hero */}
        <section className="grid items-center gap-14 py-14 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          <motion.div variants={container} initial="hidden" animate="show" className="space-y-7">
            <motion.span
              variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/20 bg-pizza-orange/10 px-4 py-1.5 text-xs font-semibold tracking-[0.16em] text-pizza-orange uppercase"
            >
              <Sparkles className="size-3.5" aria-hidden />
              Baked fresh daily
            </motion.span>

            <motion.h1
              variants={fadeUp}
              className="text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl lg:text-6xl"
            >
              Hot, <span className="text-pizza-red">fresh pizza</span> delivered to your door.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="max-w-xl text-lg leading-relaxed text-muted-foreground"
            >
              Hand-tossed dough, slow-simmered tomato sauce, and melty mozzarella — stone-baked
              to order and at your doorstep in 30 minutes or less.
            </motion.p>

            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-4">
              <Button
                size="lg"
                className="h-12 gap-2 rounded-full px-6 text-base font-semibold shadow-lg shadow-pizza-red/25"
                onClick={orderToast}
              >
                <ShoppingBag className="size-4.5" aria-hidden />
                Order now
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 gap-2 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary"
              >
                <a href="#features">
                  Why PizzaHub
                  <ArrowRight className="size-4.5" aria-hidden />
                </a>
              </Button>
            </motion.div>

            <motion.div
              variants={fadeUp}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground"
            >
              <span className="flex items-center gap-1" aria-label="Rated 4.9 out of 5">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="size-4 fill-pizza-cheese text-pizza-cheese"
                    aria-hidden
                  />
                ))}
              </span>
              <span>
                <strong className="font-semibold text-foreground">4.9/5</strong> from 2,000+ happy
                pizza lovers
              </span>
            </motion.div>
          </motion.div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: "easeOut", delay: 0.15 }}
            className="relative mx-auto aspect-square w-full max-w-[26rem]"
          >
            <div className="absolute inset-6 flex items-center justify-center overflow-hidden rounded-[3rem] bg-gradient-to-br from-pizza-red via-[#e64a19] to-pizza-orange shadow-2xl shadow-pizza-red/25">
              <div
                aria-hidden
                className="absolute -top-16 -right-16 size-56 rounded-full border-[1.5rem] border-white/10"
              />
              <div
                aria-hidden
                className="absolute -bottom-20 -left-14 size-64 rounded-full border-[1.5rem] border-white/10"
              />
              <motion.div animate={float()}>
                <Pizza
                  className="size-44 text-white drop-shadow-xl sm:size-52"
                  strokeWidth={1.15}
                  aria-hidden
                />
              </motion.div>
            </div>

            <motion.div
              animate={float(0.8)}
              className="absolute top-8 left-0 flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-xl shadow-pizza-charcoal/10 ring-1 ring-border sm:-left-4"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-pizza-orange/15 text-pizza-orange">
                <Clock className="size-5" aria-hidden />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-bold text-foreground">30 min</span>
                <span className="block text-xs text-muted-foreground">or it&apos;s free</span>
              </span>
            </motion.div>

            <motion.div
              animate={float(1.6)}
              className="absolute right-0 bottom-10 flex items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-xl shadow-pizza-charcoal/10 ring-1 ring-border sm:-right-4"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-pizza-cheese/25 text-pizza-orange">
                <Flame className="size-5" aria-hidden />
              </span>
              <span className="leading-tight">
                <span className="block text-sm font-bold text-foreground">Stone-baked</span>
                <span className="block text-xs text-muted-foreground">at 450°C</span>
              </span>
            </motion.div>
          </motion.div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-8 pb-16 md:pb-20">
          <div className="grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, ease: "easeOut", delay: index * 0.08 }}
              >
                <Card className="h-full gap-0 rounded-3xl border-border bg-card shadow-sm transition-shadow hover:shadow-md">
                  <CardHeader className="gap-3">
                    <span className="flex size-11 items-center justify-center rounded-2xl bg-pizza-red/10 text-pizza-red">
                      <feature.icon className="size-5.5" aria-hidden />
                    </span>
                    <CardTitle className="font-heading text-lg font-bold">
                      {feature.title}
                    </CardTitle>
                    <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Stack + palette */}
        <section id="foundation" className="scroll-mt-8 pb-20">
          <Card className="rounded-3xl border-border bg-card shadow-sm">
            <CardContent className="grid gap-10 p-6 sm:p-8 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
              <div className="space-y-6">
                <div className="space-y-2">
                  <h2 className="text-2xl font-extrabold sm:text-3xl">
                    A fresh foundation, ready to build on.
                  </h2>
                  <p className="leading-relaxed text-muted-foreground">
                    PizzaHub is configured with a modern, typed stack so you can go straight to
                    crafting the menu, cart, and checkout experience.
                  </p>
                </div>

                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {stack.map((item) => (
                    <li key={item} className="flex items-center gap-2.5 text-sm font-medium">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-pizza-basil/12 text-pizza-basil">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden />
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>

                <Button
                  variant="secondary"
                  size="lg"
                  className="h-11 gap-2 rounded-full px-5 font-semibold"
                  onClick={() =>
                    toast("Toasty! Sonner is connected.", {
                      description: "This notification uses the warm PizzaHub palette.",
                    })
                  }
                >
                  <Sparkles className="size-4" aria-hidden />
                  Test a toast
                </Button>
              </div>

              <div className="space-y-4">
                <h3 className="text-sm font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Warm pizza palette
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {palette.map((color) => (
                    <div key={color.name} className="space-y-2">
                      <div
                        className={cn(
                          "flex h-24 items-end rounded-2xl p-3 text-[0.65rem] font-semibold tracking-wider uppercase shadow-inner ring-1 ring-black/5",
                          color.swatch,
                          color.onSwatch
                        )}
                      >
                        Aa
                      </div>
                      <div className="leading-tight">
                        <p className="text-sm font-semibold">{color.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{color.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Brand tokens are available as Tailwind utilities like{" "}
                  <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-pizza-red">
                    bg-pizza-red
                  </code>{" "}
                  and{" "}
                  <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-pizza-orange">
                    text-pizza-orange
                  </code>
                  , and mapped to shadcn/ui&apos;s semantic colors.
                </p>
              </div>
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} PizzaHub. Made with love (and extra cheese).</p>
          <p>Next.js · Tailwind CSS · shadcn/ui · Framer Motion</p>
        </div>
      </footer>
    </div>
  );
}
