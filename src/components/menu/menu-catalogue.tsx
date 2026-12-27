"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpDown,
  ChevronDown,
  Flame,
  MapPin,
  Pizza,
  RefreshCw,
  Search,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from "lucide-react";

import { useMenuItemLink } from "@/hooks/use-menu-item-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";
import { CATEGORY_QUERY_PARAM } from "@/lib/categories";
import {
  formatCategoryLabel,
  formatMenuPrice,
  getCategoryKey,
  normalizeMenuItems,
} from "@/lib/menu";
import { cn } from "@/lib/utils";
import type { FeaturedMenuItem } from "@/types/menu";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

type LoadStatus = "loading" | "success" | "error";

interface LoadState {
  status: LoadStatus;
  items: FeaturedMenuItem[];
}

type SortOption = "default" | "price_asc" | "price_desc";

const SORT_OPTIONS: readonly { value: SortOption; label: string }[] = [
  { value: "default", label: "Recommended" },
  { value: "price_asc", label: "Price: Ascending" },
  { value: "price_desc", label: "Price: Descending" },
];

const controlLabelClass =
  "flex items-center gap-1.5 text-xs font-bold tracking-[0.12em] text-pizza-charcoal/70 uppercase";

const selectClass =
  "h-11 w-full appearance-none rounded-xl border border-input bg-background/70 px-3.5 pr-9 text-sm font-medium text-foreground shadow-xs transition-colors outline-none hover:border-pizza-orange/45 focus-visible:border-pizza-orange focus-visible:ring-2 focus-visible:ring-pizza-orange/30";

const cardGridClass =
  "grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6";

function comparePriceAscending(
  first: FeaturedMenuItem,
  second: FeaturedMenuItem
): number {
  if (first.price === null && second.price === null) return 0;
  if (first.price === null) return 1;
  if (second.price === null) return -1;
  return first.price - second.price;
}

function comparePriceDescending(
  first: FeaturedMenuItem,
  second: FeaturedMenuItem
): number {
  if (first.price === null && second.price === null) return 0;
  if (first.price === null) return 1;
  if (second.price === null) return -1;
  return second.price - first.price;
}

/* -------------------------------------------------------------------------- */
/*                              Page entry point                              */
/* -------------------------------------------------------------------------- */

export function MenuCataloguePage() {
  return (
    <Suspense fallback={<MenuCatalogueFallback />}>
      <MenuCatalogueWithSearchParams />
    </Suspense>
  );
}

function MenuCatalogueWithSearchParams() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get(CATEGORY_QUERY_PARAM) ?? undefined;

  return (
    <MenuCatalogue
      key={categoryParam ?? "all"}
      initialCategory={categoryParam}
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Header                                   */
/* -------------------------------------------------------------------------- */

function MenuHero() {
  return (
    <section className="relative isolate overflow-hidden bg-pizza-charcoal text-pizza-cream">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-28 -left-24 size-96 rounded-full bg-pizza-red/25 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-pizza-orange/20 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 size-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-pizza-cheese/5 blur-3xl" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange-light/25 bg-pizza-orange/15 px-4 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange-light uppercase">
            <Flame className="size-3.5" aria-hidden />
            Fresh from approved kitchens
          </span>
          <h1
            id="menu-heading"
            className="mt-4 font-heading text-[2.1rem] leading-[1.08] font-extrabold tracking-tight text-balance text-white sm:text-4xl lg:text-5xl"
          >
            Browse Our <span className="text-pizza-orange-light">Menu</span>
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pizza-cream/70 sm:text-lg">
            Handpicked pizzas, sides and more from local kitchens. Search by
            name, filter by category or location, and sort by price to find your
            next favourite bite.
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Catalogue content                             */
/* -------------------------------------------------------------------------- */

function MenuCatalogue({ initialCategory }: { initialCategory?: string }) {
  const prefersReducedMotion = useReducedMotion();

  const [state, setState] = useState<LoadState>({
    status: "loading",
    items: [],
  });
  const [attempt, setAttempt] = useState(0);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(() => {
    const value = initialCategory?.trim();
    if (!value || value.toLowerCase() === "all") return "all";
    return getCategoryKey(value);
  });
  const [location, setLocation] = useState("all");
  const [sort, setSort] = useState<SortOption>("default");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadMenuItems() {
      try {
        const payload = await api.get<unknown>("/api/menu", {
          auth: false,
          signal: controller.signal,
        });
        if (!active) return;

        setState({
          status: "success",
          items: normalizeMenuItems(payload),
        });
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({ status: "error", items: [] });
      }
    }

    void loadMenuItems();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", items: [] });
    setAttempt((current) => current + 1);
  }, []);

  const categoryOptions = useMemo(() => {
    const labels = new Map<string, string>();
    for (const item of state.items) {
      if (!labels.has(item.categoryKey)) {
        labels.set(item.categoryKey, item.category);
      }
    }

    if (category !== "all" && !labels.has(category)) {
      labels.set(
        category,
        formatCategoryLabel(category.replace(/-/g, " "))
      );
    }

    return [...labels.entries()]
      .map(([value, label]) => ({ value, label }))
      .sort((first, second) => first.label.localeCompare(second.label));
  }, [state.items, category]);

  const locationOptions = useMemo(() => {
    const locations = new Map<string, string>();
    for (const item of state.items) {
      const value = item.location.trim();
      if (!value || value.toLowerCase() === "location unavailable") continue;

      const key = value.toLowerCase();
      if (!locations.has(key)) locations.set(key, value);
    }

    return [...locations.values()].sort((first, second) =>
      first.localeCompare(second)
    );
  }, [state.items]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const locationKey = location !== "all" ? location.toLowerCase() : null;

    const matches = state.items.filter((item) => {
      if (query && !item.name.toLowerCase().includes(query)) return false;
      if (category !== "all" && item.categoryKey !== category) return false;
      if (
        locationKey &&
        item.location.trim().toLowerCase() !== locationKey
      ) {
        return false;
      }
      return true;
    });

    if (sort === "price_asc") {
      return [...matches].sort(comparePriceAscending);
    }
    if (sort === "price_desc") {
      return [...matches].sort(comparePriceDescending);
    }
    return matches;
  }, [state.items, search, category, location, sort]);

  const hasActiveFilters =
    search.trim() !== "" || category !== "all" || location !== "all";
  const hasActiveControls = hasActiveFilters || sort !== "default";

  const clearFilters = useCallback(() => {
    setSearch("");
    setCategory("all");
    setLocation("all");
    setSort("default");
  }, []);

  const handleSearchChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSearch(event.target.value);
  };

  const listVariants: Variants = {
    hidden: {},
    show: {
      transition: prefersReducedMotion
        ? {}
        : { staggerChildren: 0.05, delayChildren: 0.03 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 18 },
    show: {
      opacity: 1,
      y: 0,
      transition: prefersReducedMotion
        ? { duration: 0 }
        : { duration: 0.45, ease: EASE_OUT },
    },
  };

  const { status, items } = state;

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex flex-1 flex-col bg-background">
        <MenuHero />

        <section
          aria-label="Menu catalogue"
          className="relative isolate flex-1"
        >
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
          >
            <div className="absolute top-24 -right-28 size-96 rounded-full bg-pizza-orange/10 blur-3xl" />
            <div className="absolute bottom-0 -left-28 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
          </div>

          <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-24">
            {/* Filter panel */}
            <div className="-mt-8 rounded-3xl border border-border/80 bg-card p-4 shadow-xl shadow-pizza-charcoal/[0.07] sm:p-5 lg:-mt-10 lg:p-6">
              <div
                role="search"
                aria-label="Filter menu items"
                className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:items-end xl:gap-5"
              >
                <div className="md:col-span-2 xl:col-span-3">
                  <label htmlFor="menu-search" className={controlLabelClass}>
                    <Search className="size-3.5 text-pizza-orange" aria-hidden />
                    Search by name
                  </label>
                  <div className="relative mt-2">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      id="menu-search"
                      name="search"
                      type="search"
                      value={search}
                      onChange={handleSearchChange}
                      placeholder="Search dishes…"
                      autoComplete="off"
                      className="h-11 rounded-xl border-input bg-background/70 pr-10 pl-10 text-base shadow-xs placeholder:text-muted-foreground/70 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
                    />
                    {search ? (
                      <button
                        type="button"
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/50"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="xl:col-span-3">
                  <label htmlFor="menu-category" className={controlLabelClass}>
                    <Tag className="size-3.5 text-pizza-red" aria-hidden />
                    Category
                  </label>
                  <div className="relative mt-2">
                    <select
                      id="menu-category"
                      name="category"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All Categories</option>
                      {categoryOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </div>

                <div className="xl:col-span-3">
                  <label htmlFor="menu-location" className={controlLabelClass}>
                    <MapPin className="size-3.5 text-pizza-red" aria-hidden />
                    Location
                  </label>
                  <div className="relative mt-2">
                    <select
                      id="menu-location"
                      name="location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      className={selectClass}
                    >
                      <option value="all">All Locations</option>
                      {locationOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </div>

                <div className="md:col-span-2 xl:col-span-3">
                  <label htmlFor="menu-sort" className={controlLabelClass}>
                    <ArrowUpDown
                      className="size-3.5 text-pizza-orange"
                      aria-hidden
                    />
                    Sort by price
                  </label>
                  <div className="relative mt-2">
                    <select
                      id="menu-sort"
                      name="sort"
                      value={sort}
                      onChange={(event) =>
                        setSort(event.target.value as SortOption)
                      }
                      className={selectClass}
                    >
                      {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p
                  role="status"
                  aria-live="polite"
                  className="text-sm font-medium text-muted-foreground"
                >
                  {status === "loading"
                    ? "Loading menu items…"
                    : status === "error"
                      ? "Menu items could not be loaded."
                      : filteredItems.length === 0
                        ? "No dishes to show."
                        : `Showing ${filteredItems.length} ${
                            filteredItems.length === 1 ? "dish" : "dishes"
                          }${
                            hasActiveFilters
                              ? ` of ${items.length}`
                              : ""
                          }`}
                </p>

                {status === "success" && hasActiveControls ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="h-9 self-start rounded-full px-3.5 text-sm font-semibold text-pizza-red hover:bg-pizza-red/10 hover:text-pizza-red-dark sm:self-auto"
                  >
                    <X className="size-4" aria-hidden />
                    Clear filters
                  </Button>
                ) : null}
              </div>
            </div>

            {/* Results */}
            <div className="mt-8 lg:mt-10" aria-busy={status === "loading"}>
              {status === "loading" ? <MenuGridSkeleton /> : null}

              {status === "error" ? <MenuErrorState onRetry={retry} /> : null}

              {status === "success" && items.length === 0 ? (
                <MenuEmptyState
                  title="No menu items found"
                  description="There are no approved dishes listed right now. Please check back soon."
                  action={
                    <Button
                      type="button"
                      size="lg"
                      onClick={retry}
                      className="h-11 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark"
                    >
                      <RefreshCw className="size-4" aria-hidden />
                      Refresh Menu
                    </Button>
                  }
                />
              ) : null}

              {status === "success" &&
              items.length > 0 &&
              filteredItems.length === 0 ? (
                <MenuEmptyState
                  title="No menu items match your filters"
                  description="Try a different dish name, category or location — or clear your filters to see the full menu again."
                  action={
                    <Button
                      type="button"
                      size="lg"
                      onClick={clearFilters}
                      className="h-11 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark"
                    >
                      <X className="size-4" aria-hidden />
                      Clear Filters
                    </Button>
                  }
                />
              ) : null}

              {status === "success" && filteredItems.length > 0 ? (
                <motion.ul
                  variants={listVariants}
                  initial="hidden"
                  animate="show"
                  className={cardGridClass}
                >
                  {filteredItems.map((item) => (
                    <motion.li
                      key={item.id}
                      variants={itemVariants}
                      className="h-full"
                    >
                      <MenuItemCard item={item} />
                    </motion.li>
                  ))}
                </motion.ul>
              ) : null}
            </div>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}

/* -------------------------------------------------------------------------- */
/*                                   Cards                                    */
/* -------------------------------------------------------------------------- */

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

function MenuItemCard({ item }: { item: FeaturedMenuItem }) {
  const { href, onClick } = useMenuItemLink(item.id);

  return (
    <article
      aria-label={item.name}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card text-card-foreground shadow-sm shadow-pizza-charcoal/5 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:border-pizza-orange/45 hover:shadow-xl hover:shadow-pizza-charcoal/10 motion-reduce:transform-none motion-reduce:transition-none"
    >
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-pizza-charcoal">
        <MenuItemImage key={item.image ?? "image-fallback"} item={item} />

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

        <p
          title={item.description || undefined}
          className={cn(
            "mt-2 line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed",
            item.description
              ? "text-muted-foreground"
              : "text-transparent select-none"
          )}
        >
          {item.description || "No description available."}
        </p>

        <dl className="mt-4 space-y-2 text-sm">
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

/* -------------------------------------------------------------------------- */
/*                            Loading / empty states                          */
/* -------------------------------------------------------------------------- */

function MenuGridSkeleton() {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading menu items…</span>
      <ul aria-hidden className={cardGridClass}>
        {Array.from({ length: 6 }, (_, index) => (
          <li
            key={index}
            className="flex h-full flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/5"
          >
            <div className="aspect-[16/10] w-full animate-pulse bg-muted motion-reduce:animate-none" />
            <div className="flex flex-1 flex-col p-5 sm:p-6">
              <div className="h-6 w-4/5 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-4 w-2/3 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-5 h-4 w-1/2 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-3 h-4 w-2/3 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-auto pt-6">
                <div className="h-11 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MenuErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center rounded-3xl border border-border/80 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/5 sm:py-14"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-red/10 text-pizza-red ring-1 ring-pizza-red/20">
        <AlertCircle className="size-7" aria-hidden />
      </span>
      <h2 className="mt-5 font-heading text-xl font-bold text-pizza-charcoal sm:text-2xl">
        We couldn&apos;t load the menu
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        Our kitchen connection had a hiccup. Please try again in a moment.
      </p>
      <Button
        type="button"
        size="lg"
        onClick={onRetry}
        className="mt-6 h-11 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-md shadow-pizza-red/20 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60"
      >
        <RefreshCw className="size-4" aria-hidden />
        Try Again
      </Button>
    </div>
  );
}

function MenuEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: ReactNode;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center rounded-3xl border border-dashed border-pizza-orange/35 bg-card px-6 py-12 text-center shadow-sm shadow-pizza-charcoal/5 sm:py-14"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <UtensilsCrossed className="size-7" aria-hidden />
      </span>
      <h2 className="mt-5 font-heading text-xl font-bold text-pizza-charcoal sm:text-2xl">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
      <div className="mt-6">{action}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Suspense fallback                             */
/* -------------------------------------------------------------------------- */

function MenuCatalogueFallback() {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <MenuHero />
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20 lg:pb-24">
        <div className="-mt-8 rounded-3xl border border-border/80 bg-card p-4 shadow-xl shadow-pizza-charcoal/[0.07] sm:p-5 lg:-mt-10 lg:p-6">
          <div
            aria-hidden
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:items-end xl:gap-5"
          >
            <div className="md:col-span-2 xl:col-span-3">
              <div className="h-4 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-11 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div className="xl:col-span-3">
              <div className="h-4 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-11 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div className="xl:col-span-3">
              <div className="h-4 w-20 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-11 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div className="md:col-span-2 xl:col-span-3">
              <div className="h-4 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-11 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
          </div>
          <div className="mt-4 border-t border-border/70 pt-4">
            <div className="h-4 w-36 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          </div>
        </div>

        <div className="mt-8 lg:mt-10">
          <MenuGridSkeleton />
        </div>
      </div>
    </main>
  );
}
