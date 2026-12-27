import {
  Beef,
  Crown,
  CupSoda,
  Drumstick,
  Leaf,
  Pizza,
  type LucideIcon,
} from "lucide-react";

import { routes } from "@/lib/navigation";

/** Query-string key read by the `/menu` page to pre-filter the catalog. */
export const CATEGORY_QUERY_PARAM = "category";

export type CategorySlug =
  | "classic"
  | "vegetarian"
  | "meat-lovers"
  | "specialty"
  | "sides"
  | "beverages";

export interface CategoryTheme {
  /** Gradient applied to the icon tile. */
  tile: string;
  tileShadow: string;
  watermark: string;
  accentText: string;
  arrowHover: string;
  hoverBorder: string;
  hoverShadow: string;
}

export interface PizzaCategory {
  slug: CategorySlug;
  /** Full display name shown on the category card. */
  label: string;
  description: string;
  icon: LucideIcon;
  theme: CategoryTheme;
}

/**
 * The six menu categories shown on the Home page. Slugs are the values the
 * `/menu` page should accept in `?category=<slug>`.
 *
 * Theme values are complete, literal Tailwind class strings so the compiler
 * can detect them.
 */
export const pizzaCategories: readonly PizzaCategory[] = [
  {
    slug: "classic",
    label: "Classic Pizzas",
    description:
      "Timeless favourites like Margherita and pepperoni, stone-baked to golden perfection.",
    icon: Pizza,
    theme: {
      tile: "from-pizza-red to-pizza-red-dark",
      tileShadow: "shadow-pizza-red/25",
      watermark: "text-pizza-red",
      accentText: "text-pizza-red",
      arrowHover: "group-hover:bg-pizza-red",
      hoverBorder: "group-hover:border-pizza-red/35",
      hoverShadow: "group-hover:shadow-pizza-red/10",
    },
  },
  {
    slug: "vegetarian",
    label: "Vegetarian Pizzas",
    description:
      "Garden-fresh veggies and melty mozzarella piled high on a crispy, stone-baked crust.",
    icon: Leaf,
    theme: {
      tile: "from-pizza-basil to-[#1e5e3e]",
      tileShadow: "shadow-pizza-basil/25",
      watermark: "text-pizza-basil",
      accentText: "text-pizza-basil",
      arrowHover: "group-hover:bg-pizza-basil",
      hoverBorder: "group-hover:border-pizza-basil/35",
      hoverShadow: "group-hover:shadow-pizza-basil/10",
    },
  },
  {
    slug: "meat-lovers",
    label: "Meat Lovers",
    description:
      "Loaded with smoky bacon, spicy sausage, ham and pepperoni in every single bite.",
    icon: Beef,
    theme: {
      tile: "from-[#c2410c] to-[#7f1d1d]",
      tileShadow: "shadow-[#c2410c]/25",
      watermark: "text-[#c2410c]",
      accentText: "text-[#b93a0b]",
      arrowHover: "group-hover:bg-[#c2410c]",
      hoverBorder: "group-hover:border-[#c2410c]/35",
      hoverShadow: "group-hover:shadow-[#c2410c]/10",
    },
  },
  {
    slug: "specialty",
    label: "Specialty / Gourmet Pizzas",
    description:
      "Chef-crafted recipes with premium toppings and bold, unforgettable flavour combos.",
    icon: Crown,
    theme: {
      tile: "from-[#d99a00] to-[#b45309]",
      tileShadow: "shadow-pizza-orange/25",
      watermark: "text-pizza-orange",
      accentText: "text-[#b45309]",
      arrowHover: "group-hover:bg-pizza-orange",
      hoverBorder: "group-hover:border-pizza-orange/40",
      hoverShadow: "group-hover:shadow-pizza-orange/10",
    },
  },
  {
    slug: "sides",
    label: "Sides & Appetizers",
    description:
      "Garlic breads, crispy wings and cheesy dippers to round out your pizza feast.",
    icon: Drumstick,
    theme: {
      tile: "from-pizza-crust to-[#5d3a1a]",
      tileShadow: "shadow-pizza-crust/25",
      watermark: "text-pizza-crust",
      accentText: "text-pizza-crust",
      arrowHover: "group-hover:bg-pizza-crust",
      hoverBorder: "group-hover:border-pizza-crust/35",
      hoverShadow: "group-hover:shadow-pizza-crust/10",
    },
  },
  {
    slug: "beverages",
    label: "Beverages & Desserts",
    description:
      "Ice-cold drinks and sweet treats to finish every slice on a high note.",
    icon: CupSoda,
    theme: {
      tile: "from-[#b8325a] to-[#7a1e3d]",
      tileShadow: "shadow-[#b8325a]/25",
      watermark: "text-[#b8325a]",
      accentText: "text-[#a3214b]",
      arrowHover: "group-hover:bg-[#b8325a]",
      hoverBorder: "group-hover:border-[#b8325a]/35",
      hoverShadow: "group-hover:shadow-[#b8325a]/10",
    },
  },
];

/** Builds the menu link for a category, e.g. `/menu?category=classic`. */
export function getCategoryHref(slug: CategorySlug): string {
  return `${routes.menu}?${CATEGORY_QUERY_PARAM}=${slug}`;
}
