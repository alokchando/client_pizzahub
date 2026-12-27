"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Flame,
  MapPin,
  Pizza,
  RefreshCw,
  Store,
  Tag,
} from "lucide-react";

import { useMenuItemLink } from "@/hooks/use-menu-item-link";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import {
  FEATURED_MENU_QUERY,
  formatMenuPrice,
  normalizeFeaturedMenu,
} from "@/lib/menu";
import { routes } from "@/lib/navigation";
import type { FeaturedMenuItem } from "@/types/menu";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type LoadStatus = "loading" | "success" | "error";

interface LoadState {
  status: LoadStatus;
  items: FeaturedMenuItem[];
}

export function FeaturedMenuSection() {
  const prefersReducedMotion = useReducedMotion();
  const [state, setState] = useState<LoadState>({
    status: "loading",
    items: [],
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadFeaturedItems() {
      try {
        const payload = await api.get<unknown>("/api/menu", {
          query: FEATURED_MENU_QUERY,
          auth: false,
          signal: controller.signal,
        });
        if (!active) return;

        setState({
          status: "success",
          items: normalizeFeaturedMenu(payload),
        });
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({ status: "error", items: [] });
      }
    }

    void loadFeaturedItems();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", items: [] });
    setAttempt((current) => current + 1);
  }, []);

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
    hidden: { opacity: 0, y: 26 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.55, ease: EASE_OUT },
    },
  };

  const { status, items } = state;

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="featured-menu"
        aria-labelledby="featured-heading"
        className="relative isolate scroll-mt-24 overflow-hidden bg-pizza-charcoal text-pizza-cream"
      >
        {/* Warm ambient glows against the charcoal backdrop */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-28 -right-24 size-[26rem] rounded-full bg-pizza-red/20 blur-3xl" />
          <div className="absolute -bottom-36 -left-28 size-[26rem] rounded-full bg-pizza-orange/15 blur-3xl" />
          <div className="absolute top-1/3 left-1/2 size-72 -translate-x-1/2 rounded-full bg-pizza-cheese/5 blur-3xl" />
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
              <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange-light/25 bg-pizza-orange/15 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange-light uppercase">
                <Flame className="size-3.5" aria-hidden />
                Fan favourites
              </span>
              <h2
                id="featured-heading"
                className="mt-4 font-heading text-3xl font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-[2.6rem]"
              >
                Featured Menu Items
              </h2>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-pizza-cream/70 sm:text-lg">
                Handpicked favourites from our approved kitchens — baked fresh,
                packed with flavour and ready for your next craving.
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
                className="h-12 w-full gap-2 rounded-full border-white/20 bg-white/5 px-6 text-base font-semibold text-white shadow-sm hover:border-pizza-orange-light/50 hover:bg-white/10 hover:text-white sm:w-auto"
              >
                <Link href={routes.menu}>
                  Browse Full Menu
                  <ArrowRight
                    className="size-4.5 text-pizza-orange-light"
                    aria-hidden
                  />
                </Link>
              </Button>
            </motion.div>
          </div>

          <div
            aria-busy={status === "loading"}
            className="mt-10 lg:mt-14"
          >
            {status === "loading" ? <FeaturedMenuSkeleton /> : null}

            {status === "error" ? <FeaturedMenuError onRetry={retry} /> : null}

            {status === "success" && items.length === 0 ? (
              <FeaturedMenuEmpty />
            ) : null}

            {status === "success" && items.length > 0 ? (
              <motion.ul
                variants={grid}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.1 }}
                className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"
              >
                {items.map((item) => (
                  <motion.li
                    key={item.id}
                    variants={card}
                    className="h-full"
                  >
                    <FeaturedMenuCard item={item} />
                  </motion.li>
                ))}
              </motion.ul>
            ) : null}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}

function MenuItemImage({ item }: { item: FeaturedMenuItem }) {
  const [failed, setFailed] = useState(false);

  if (!item.image || failed) {
    return (
      <div
        role="img"
        aria-label={`${item.name} — image unavailable`}
        className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-pizza-red/25 via-pizza-orange/20 to-pizza-cheese/25"
      >
        <Pizza
          className="size-16 text-pizza-orange/60"
          strokeWidth={1.25}
          aria-hidden
        />
      </div>
    );
  }

  return (
    <Image
      src={item.image}
      alt={item.name}
      fill
      unoptimized
      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      onError={() => setFailed(true)}
      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
    />
  );
}

function FeaturedMenuCard({ item }: { item: FeaturedMenuItem }) {
  const { href, onClick } = useMenuItemLink(item.id);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-card text-card-foreground shadow-xl shadow-black/20 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:border-pizza-orange/45 hover:shadow-2xl hover:shadow-black/35 motion-reduce:transform-none motion-reduce:transition-none">
      {/* Fixed aspect ratio keeps every card's media area identical */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-pizza-charcoal">
        <MenuItemImage
          key={item.image ?? "image-fallback"}
          item={item}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/55 to-transparent"
        />

        <span className="absolute top-4 left-4 inline-flex max-w-[calc(100%-2rem)] items-center gap-1.5 rounded-full bg-pizza-charcoal/85 px-3 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-md">
          <Tag
            className="size-3.5 shrink-0 text-pizza-orange-light"
            aria-hidden
          />
          <span className="truncate">{item.category}</span>
        </span>

        <span className="absolute right-4 bottom-4 rounded-full bg-pizza-red px-3.5 py-1.5 font-heading text-base font-extrabold text-white shadow-lg shadow-black/25 ring-1 ring-white/20">
          {formatMenuPrice(item.price)}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3
          title={item.name}
          className="line-clamp-2 min-h-[3.5rem] font-heading text-xl leading-snug font-bold tracking-tight text-pizza-charcoal"
        >
          {item.name}
        </h3>

        <dl className="mt-3 space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <Store
              className="size-4 shrink-0 text-pizza-orange"
              aria-hidden
            />
            <dt className="sr-only">Vendor</dt>
            <dd
              title={item.vendorName}
              className="truncate font-semibold text-pizza-charcoal/85"
            >
              {item.vendorName}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="size-4 shrink-0 text-pizza-red" aria-hidden />
            <dt className="sr-only">Location</dt>
            <dd title={item.location} className="truncate text-muted-foreground">
              {item.location}
            </dd>
          </div>
        </dl>

        <div className="mt-auto pt-5">
          <Button
            asChild
            size="lg"
            className="h-11 w-full rounded-full bg-pizza-red px-5 text-sm font-bold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60"
          >
            <Link
              href={href}
              onClick={onClick}
              aria-label={`View Details for ${item.name}`}
            >
              View Details
              <ArrowRight
                className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 motion-reduce:transform-none"
                aria-hidden
              />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

function FeaturedMenuSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading featured menu items…</span>
      <ul
        aria-hidden
        className="grid auto-rows-fr grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <li
            key={index}
            className="flex h-full flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]"
          >
            <div className="aspect-[16/10] w-full animate-pulse bg-white/10 motion-reduce:animate-none" />
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <div className="h-7 w-4/5 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
              <div className="mt-5 h-4 w-1/2 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
              <div className="mt-3 h-4 w-2/3 animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
              <div className="mt-auto pt-6">
                <div className="h-11 w-full animate-pulse rounded-full bg-white/10 motion-reduce:animate-none" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeaturedMenuError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center sm:py-14"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-red/20 text-pizza-orange-light ring-1 ring-pizza-red/30">
        <AlertCircle className="size-7" aria-hidden />
      </span>
      <h3 className="mt-5 font-heading text-xl font-bold text-white sm:text-2xl">
        We couldn&apos;t load the featured menu
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-pizza-cream/70 sm:text-base">
        Our kitchen connection had a hiccup. Please try again in a moment.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button
          type="button"
          size="lg"
          onClick={onRetry}
          className="h-11 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-md shadow-black/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60"
        >
          <RefreshCw className="size-4" aria-hidden />
          Try Again
        </Button>
        <Button
          asChild
          variant="outline"
          size="lg"
          className="h-11 rounded-full border-white/20 bg-transparent px-6 text-sm font-semibold text-white hover:bg-white/10 hover:text-white"
        >
          <Link href={routes.menu}>Browse Full Menu</Link>
        </Button>
      </div>
    </div>
  );
}

function FeaturedMenuEmpty() {
  return (
    <div
      role="status"
      className="flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center sm:py-14"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/15 text-pizza-orange-light ring-1 ring-pizza-orange/25">
        <Pizza className="size-7" aria-hidden />
      </span>
      <h3 className="mt-5 font-heading text-xl font-bold text-white sm:text-2xl">
        Fresh favourites are on their way
      </h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-pizza-cream/70 sm:text-base">
        No featured dishes are listed right now. Explore the full menu to see
        everything available from our kitchens.
      </p>
      <Button
        asChild
        size="lg"
        className="mt-6 h-11 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-md shadow-black/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60"
      >
        <Link href={routes.menu}>
          Browse Full Menu
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
    </div>
  );
}
