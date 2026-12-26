# PizzaHub — Frontend

Next.js (App Router) storefront for PizzaHub, styled with a warm pizza-themed palette.

## Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Turbopack)
- **Styling:** Tailwind CSS v4 + `tw-animate-css`
- **UI components:** shadcn/ui (Radix primitives, `radix-nova` style)
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Toasts:** Sonner (mounted globally in `src/app/layout.tsx`)

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # production build
npm run lint    # eslint
```

## Project layout

```
src/
  app/
    globals.css      # Tailwind v4 theme, brand palette, shadcn tokens, Sonner styles
    layout.tsx       # Root layout: Plus Jakarta Sans, metadata, <Toaster />
    page.tsx         # Starter landing page using every integration
  components/ui/     # shadcn/ui components (button, card)
  lib/utils.ts       # cn() helper
```

Add more shadcn/ui components with:

```bash
npx shadcn@latest add <component>
```

## Theme

Brand tokens live in `src/app/globals.css` and are exposed as Tailwind utilities and shadcn/ui semantic colors.

| Token | Value | Usage |
| --- | --- | --- |
| `--pizza-red` | `#D32F2F` | Primary brand color (`bg-pizza-red`, `bg-primary`) |
| `--pizza-orange` | `#F57C00` | Accent / focus ring (`text-pizza-orange`, `bg-ring`) |
| `--pizza-cream` | `#FFF8F0` | Page background (`bg-pizza-cream`, `bg-background`) |
| `--pizza-charcoal` | `#1F2937` | Body text (`text-pizza-charcoal`, `text-foreground`) |

Supporting shades: cheese `#FFC857`, basil `#2F855A`, crust `#8B5A2B`, plus a warm `.dark` variant.

Fonts: **Plus Jakarta Sans** is loaded in `layout.tsx` and drives both body text and headings (`font-heading` is applied to all `h1`–`h6` in `globals.css`).
