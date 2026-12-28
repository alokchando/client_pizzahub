"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Flame,
  Home,
  Info,
  LoaderCircle,
  Mail,
  MapPin,
  Pizza,
  RefreshCw,
  SearchX,
  Send,
  ShieldAlert,
  ShoppingBag,
  Store,
  Tag,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/auth/field-error";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api, ApiError } from "@/lib/api";
import { formatMenuPrice, normalizeMenuItemDetail } from "@/lib/menu";
import { routes } from "@/lib/navigation";
import { normalizeUserRole } from "@/types/auth";
import type { MenuItemDetail } from "@/types/menu";

type DetailStatus = "loading" | "success" | "invalid" | "not-found" | "error";

interface DetailState {
  status: DetailStatus;
  item: MenuItemDetail | null;
}

interface OrderFormErrors {
  deliveryDate?: string;
  deliveryAddress?: string;
  form?: string;
}

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-base font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60";

const secondaryActionClass =
  "h-12 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary";

const fieldLabelClass =
  "flex items-center justify-between gap-2 text-sm font-semibold text-pizza-charcoal";

const textareaClass =
  "w-full min-h-[6.25rem] resize-y rounded-xl border border-input bg-background/70 px-3.5 py-3 text-base leading-relaxed text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/60 hover:border-pizza-orange/45 focus-visible:border-pizza-orange focus-visible:ring-2 focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm";

function sameId(first: string | null | undefined, second: string | null | undefined) {
  if (!first || !second) return false;
  return (
    String(first).trim().toLowerCase() === String(second).trim().toLowerCase()
  );
}

function getTodayInputValue(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

export function MenuItemDetailView({ id }: { id: string }) {
  const [state, setState] = useState<DetailState>({
    status: "loading",
    item: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadMenuItem() {
      try {
        const payload = await api.get<unknown>(
          `/api/menu/${encodeURIComponent(id)}`,
          {
            auth: false,
            signal: controller.signal,
          }
        );
        if (!active) return;

        const item = normalizeMenuItemDetail(payload);
        if (!item) {
          setState({ status: "invalid", item: null });
          return;
        }

        setState({ status: "success", item });
      } catch (error) {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError) {
          if (error.status === 400 || error.status === 422) {
            setState({ status: "invalid", item: null });
            return;
          }
          if (error.status === 404) {
            setState({ status: "not-found", item: null });
            return;
          }
        }

        setState({ status: "error", item: null });
      }
    }

    void loadMenuItem();

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, id]);

  const retry = useCallback(() => {
    setState({ status: "loading", item: null });
    setAttempt((current) => current + 1);
  }, []);

  return (
    <main className="relative isolate flex-1 overflow-hidden bg-background">
      {/* Warm brand ambience */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-28 -right-24 size-96 rounded-full bg-pizza-orange/10 blur-3xl" />
        <div className="absolute -bottom-28 -left-24 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
        <div className="absolute top-1/3 left-1/2 size-72 -translate-x-1/2 rounded-full bg-pizza-cheese/10 blur-3xl" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-14">
        <Link
          href={routes.menu}
          className="inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-pizza-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ArrowLeft className="size-4 text-pizza-orange" aria-hidden />
          Back to Menu
        </Link>

        <div className="mt-6">
          {state.status === "loading" ? <MenuItemDetailSkeleton /> : null}

          {state.status === "invalid" ? (
            <DetailStateCard
              icon={Pizza}
              title="Invalid menu item link"
              description={"The link you followed doesn't point to a valid menu item. Head back to the menu to pick something delicious."}
              role="alert"
              actions={
                <>
                  <Button asChild size="lg" className={primaryActionClass}>
                    <Link href={routes.menu}>
                      <UtensilsCrossed className="size-4.5" aria-hidden />
                      Browse Menu
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className={secondaryActionClass}
                  >
                    <Link href={routes.home}>
                      <Home className="size-4.5 text-pizza-orange" aria-hidden />
                      Back to Home
                    </Link>
                  </Button>
                </>
              }
            />
          ) : null}

          {state.status === "not-found" ? (
            <DetailStateCard
              icon={SearchX}
              title="Menu item not found"
              description="This dish may have been removed or is no longer listed by its kitchen. Explore the menu for something else fresh out of the oven."
              role="status"
              actions={
                <>
                  <Button asChild size="lg" className={primaryActionClass}>
                    <Link href={routes.menu}>
                      <ArrowRight className="size-4.5" aria-hidden />
                      Browse Menu
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className={secondaryActionClass}
                  >
                    <Link href={routes.home}>
                      <Home className="size-4.5 text-pizza-orange" aria-hidden />
                      Back to Home
                    </Link>
                  </Button>
                </>
              }
            />
          ) : null}

          {state.status === "error" ? (
            <DetailStateCard
              icon={AlertCircle}
              title="We couldn't load this menu item"
              description="Our kitchen connection had a hiccup. Check your connection and try again in a moment."
              role="alert"
              actions={
                <>
                  <Button
                    type="button"
                    size="lg"
                    onClick={retry}
                    className={primaryActionClass}
                  >
                    <RefreshCw className="size-4.5" aria-hidden />
                    Try Again
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className={secondaryActionClass}
                  >
                    <Link href={routes.menu}>Browse Menu</Link>
                  </Button>
                </>
              }
            />
          ) : null}

          {state.status === "success" && state.item ? (
            <MenuItemDetailContent item={state.item} />
          ) : null}
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*                              Detail content                                */
/* -------------------------------------------------------------------------- */

function MenuItemDetailContent({ item }: { item: MenuItemDetail }) {
  const { user } = useAuth();
  const role = user ? normalizeUserRole(user.role) : "customer";

  const isAdmin = role === "admin";
  const isVendor = role === "vendor";
  const isOwnerVendor =
    isVendor && sameId(user?.id, item.vendorId ?? item.vendor?.id);
  const isApproved = !item.status || item.status === "approved";

  let orderingDisabledReason: string | null = null;
  if (isAdmin) {
    orderingDisabledReason =
      "Admin accounts can browse the menu, but only customers can place orders.";
  } else if (isOwnerVendor) {
    orderingDisabledReason =
      "This is one of your own menu items, so you can't order it from your vendor account.";
  } else if (isVendor) {
    orderingDisabledReason =
      "Vendor accounts can browse the menu, but only customers can place orders.";
  } else if (!isApproved) {
    orderingDisabledReason =
      "This item isn't approved for ordering right now.";
  }

  const vendor = item.vendor;
  const ownerName = vendor?.name?.trim() || null;
  const showOwnerName =
    ownerName && ownerName.toLowerCase() !== item.vendorName.toLowerCase();

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
      {/* Item details */}
      <section
        aria-labelledby="menu-item-heading"
        className="lg:col-span-7"
      >
        <article className="overflow-hidden rounded-[2rem] border border-border/80 bg-card shadow-xl shadow-pizza-charcoal/[0.07]">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-pizza-charcoal">
            <DetailImage item={item} />
            <div
              aria-hidden
              className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-pizza-red px-4 py-2 font-heading text-2xl font-extrabold text-white shadow-lg shadow-black/25 ring-1 ring-white/20"
            >
              {formatMenuPrice(item.price)}
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-pizza-charcoal px-3.5 py-1.5 text-xs font-bold tracking-wide text-white">
                <Tag
                  className="size-3.5 text-pizza-orange-light"
                  aria-hidden
                />
                {item.category}
              </span>
              {item.featured ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3.5 py-1.5 text-xs font-bold text-pizza-red">
                  <Flame className="size-3.5 text-pizza-orange" aria-hidden />
                  Featured
                </span>
              ) : null}
              {!isApproved ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/10 px-3.5 py-1.5 text-xs font-bold text-destructive">
                  Currently unavailable
                </span>
              ) : null}
            </div>

            <h1
              id="menu-item-heading"
              className="mt-4 font-heading text-3xl leading-tight font-extrabold tracking-tight text-balance text-pizza-charcoal sm:text-4xl"
            >
              {item.name}
            </h1>

            <p className="mt-4 text-base leading-relaxed whitespace-pre-line text-muted-foreground sm:text-lg">
              {item.description ||
                "No description has been added for this dish yet."}
            </p>

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-border/80 bg-background/70 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pizza-red/10 text-pizza-red ring-1 ring-pizza-red/15">
                <MapPin className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Location
                </p>
                <p className="mt-1 font-semibold text-pizza-charcoal">
                  {item.location}
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-border/70 pt-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                    <Store className="size-5.5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold tracking-[0.14em] text-muted-foreground uppercase">
                      Vendor
                    </p>
                    <p className="mt-0.5 font-heading text-lg font-bold text-pizza-charcoal">
                      {item.vendorName}
                    </p>
                    {showOwnerName ? (
                      <p className="text-sm text-muted-foreground">
                        Run by {ownerName}
                      </p>
                    ) : null}
                  </div>
                </div>

                {vendor?.email ? (
                  <a
                    href={`mailto:${vendor.email}`}
                    className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background/70 px-3.5 py-2 text-sm font-semibold text-pizza-charcoal transition-colors hover:border-pizza-orange/40 hover:bg-pizza-orange/10 hover:text-pizza-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
                  >
                    <Mail
                      className="size-4 shrink-0 text-pizza-orange"
                      aria-hidden
                    />
                    <span className="truncate">{vendor.email}</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* Order form */}
      <OrderFormCard
        item={item}
        disabledReason={orderingDisabledReason}
      />
    </div>
  );
}

function DetailImage({ item }: { item: MenuItemDetail }) {
  const [failed, setFailed] = useState(false);

  if (!item.image || failed) {
    return (
      <div
        role="img"
        aria-label={`${item.name} — image unavailable`}
        className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-pizza-red/25 via-pizza-orange/20 to-pizza-cheese/25"
      >
        <Pizza
          className="size-24 text-pizza-orange/60"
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
      preload
      sizes="(min-width: 1024px) 58vw, 100vw"
      onError={() => setFailed(true)}
      className="object-cover"
    />
  );
}

/* -------------------------------------------------------------------------- */
/*                                Order form                                  */
/* -------------------------------------------------------------------------- */

function OrderFormCard({
  item,
  disabledReason,
}: {
  item: MenuItemDetail;
  disabledReason: string | null;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [deliveryDate, setDeliveryDate] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [errors, setErrors] = useState<OrderFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderingDisabled = Boolean(disabledReason);
  const today = getTodayInputValue();

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (orderingDisabled || isSubmitting) return;

    // Placing an order is a protected action: send guests to sign in rather
    // than failing with an unauthorized API error.
    if (!user) {
      router.push(routes.signIn);
      return;
    }

    const dateValue = deliveryDate.trim();
    const addressValue = deliveryAddress.trim();
    const nextErrors: OrderFormErrors = {};

    if (!dateValue) {
      nextErrors.deliveryDate = "Please choose a delivery date.";
    } else if (Number.isNaN(Date.parse(dateValue))) {
      nextErrors.deliveryDate = "Enter a valid delivery date.";
    } else if (dateValue < today) {
      nextErrors.deliveryDate = "The delivery date can't be in the past.";
    }

    if (!addressValue) {
      nextErrors.deliveryAddress = "Please enter your delivery address.";
    }

    if (nextErrors.deliveryDate || nextErrors.deliveryAddress) {
      setErrors(nextErrors);
      toast.error("Please complete the order details", {
        description:
          "Add a delivery date and address so we know when and where to bring your order.",
      });
      document
        .getElementById(
          nextErrors.deliveryDate ? "delivery-date" : "delivery-address"
        )
        ?.focus();
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await api.post<{ message?: string; order?: unknown }>("/api/orders", {
        itemId: item.id,
        deliveryDate: dateValue,
        deliveryAddress: addressValue,
        message: specialInstructions.trim(),
      });

      setDeliveryDate("");
      setDeliveryAddress("");
      setSpecialInstructions("");
      toast.success("Order placed successfully", {
        description:
          "Your order is now with the kitchen. We'll keep you posted as it's prepared.",
      });
    } catch (error) {
      if (error instanceof ApiError && error.isUnauthorized) {
        router.push(routes.signIn);
        return;
      }

      let message =
        "We couldn't reach PizzaHub. Check your connection and try again.";

      if (error instanceof ApiError) {
        message = error.message || message;
      } else if (error instanceof Error && error.message) {
        message = error.message;
      }

      setErrors({ form: message });
      toast.error("Couldn't place your order", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <aside
      aria-labelledby="order-heading"
      className="lg:col-span-5 lg:sticky lg:top-24"
    >
      <div className="rounded-[2rem] border border-border/80 bg-card p-6 shadow-xl shadow-pizza-charcoal/[0.07] sm:p-7">
        <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3.5 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-red uppercase">
          <ShoppingBag className="size-3.5 text-pizza-orange" aria-hidden />
          Order Form
        </span>
        <h2
          id="order-heading"
          className="mt-3 font-heading text-2xl font-extrabold tracking-tight text-pizza-charcoal sm:text-[1.75rem]"
        >
          Place Your Order
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Choose when you&apos;d like your food delivered and where to bring it.
          No online payment needed — pay when your order arrives.
        </p>

        {disabledReason ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-pizza-orange/30 bg-pizza-orange/10 px-4 py-3 text-sm text-pizza-charcoal"
          >
            <ShieldAlert
              className="mt-0.5 size-4.5 shrink-0 text-pizza-orange"
              aria-hidden
            />
            <p className="leading-relaxed">
              <span className="font-bold">Ordering unavailable.</span>{" "}
              {disabledReason}
            </p>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting || undefined}
          className="mt-6"
        >
          {errors.form ? (
            <div
              id="order-form-error"
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                aria-hidden
              />
              <p>{errors.form}</p>
            </div>
          ) : null}

          <fieldset
            disabled={orderingDisabled || isSubmitting}
            className="space-y-5"
          >
            <div>
              <label htmlFor="delivery-date" className={fieldLabelClass}>
                <span>
                  Delivery Date <span className="text-pizza-red">*</span>
                </span>
              </label>
              <div className="relative mt-1.5">
                <CalendarDays
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="delivery-date"
                  name="deliveryDate"
                  type="date"
                  min={today}
                  value={deliveryDate}
                  onChange={(event) => {
                    setDeliveryDate(event.target.value);
                    if (errors.deliveryDate || errors.form) {
                      setErrors((previous) => ({
                        ...previous,
                        deliveryDate: undefined,
                        form: undefined,
                      }));
                    }
                  }}
                  required
                  aria-required="true"
                  aria-invalid={errors.deliveryDate ? true : undefined}
                  aria-describedby={
                    errors.deliveryDate ? "delivery-date-error" : undefined
                  }
                  className="h-11 rounded-xl border-input bg-background/70 pr-3.5 pl-10 text-base placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm"
                />
              </div>
              <FieldError
                id="delivery-date-error"
                message={errors.deliveryDate}
              />
            </div>

            <div>
              <label htmlFor="delivery-address" className={fieldLabelClass}>
                <span>
                  Delivery Address <span className="text-pizza-red">*</span>
                </span>
              </label>
              <textarea
                id="delivery-address"
                name="deliveryAddress"
                rows={3}
                value={deliveryAddress}
                onChange={(event) => {
                  setDeliveryAddress(event.target.value);
                  if (errors.deliveryAddress || errors.form) {
                    setErrors((previous) => ({
                      ...previous,
                      deliveryAddress: undefined,
                      form: undefined,
                    }));
                  }
                }}
                required
                aria-required="true"
                aria-invalid={errors.deliveryAddress ? true : undefined}
                aria-describedby={
                  errors.deliveryAddress
                    ? "delivery-address-error"
                    : undefined
                }
                placeholder="Street, apartment, city, ZIP code"
                className={`${textareaClass} mt-1.5`}
              />
              <FieldError
                id="delivery-address-error"
                message={errors.deliveryAddress}
              />
            </div>

            <div>
              <label
                htmlFor="special-instructions"
                className={fieldLabelClass}
              >
                <span>Special Instructions</span>
                <span className="text-xs font-medium text-muted-foreground">
                  Optional
                </span>
              </label>
              <textarea
                id="special-instructions"
                name="message"
                rows={3}
                value={specialInstructions}
                onChange={(event) => {
                  setSpecialInstructions(event.target.value);
                  if (errors.form) {
                    setErrors((previous) => ({
                      ...previous,
                      form: undefined,
                    }));
                  }
                }}
                placeholder="Allergies, gate code, leave at the door…"
                className={`${textareaClass} mt-1.5`}
              />
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={orderingDisabled || isSubmitting}
              className="h-12 w-full rounded-full bg-pizza-red px-6 text-base font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60 disabled:opacity-60"
            >
              {isSubmitting ? (
                <LoaderCircle
                  className="size-4.5 animate-spin"
                  aria-hidden
                />
              ) : (
                <Send className="size-4.5" aria-hidden />
              )}
              {isSubmitting ? "Placing Order…" : "Place Order"}
            </Button>
          </fieldset>

          <p className="mt-4 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0 text-pizza-orange" aria-hidden />
            Your order goes straight to the kitchen for confirmation.
          </p>
        </form>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------------------- */
/*                             Status & skeletons                            */
/* -------------------------------------------------------------------------- */

function DetailStateCard({
  icon: Icon,
  title,
  description,
  role,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  role: "alert" | "status";
  actions: ReactNode;
}) {
  return (
    <section
      role={role}
      className="mx-auto flex max-w-2xl flex-col items-center rounded-[2rem] border border-border/80 bg-card px-6 py-12 text-center shadow-xl shadow-pizza-charcoal/[0.07] sm:px-10 sm:py-14"
    >
      <span className="flex size-16 items-center justify-center rounded-2xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
        <Icon className="size-8" aria-hidden />
      </span>
      <h1 className="mt-5 font-heading text-2xl font-extrabold tracking-tight text-balance text-pizza-charcoal sm:text-3xl">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
      <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
        {actions}
      </div>
    </section>
  );
}

function MenuItemDetailSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10"
    >
      <span className="sr-only">Loading menu item…</span>

      <div aria-hidden className="lg:col-span-7">
        <div className="overflow-hidden rounded-[2rem] border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/5">
          <div className="aspect-[16/10] w-full animate-pulse bg-muted motion-reduce:animate-none" />
          <div className="p-6 sm:p-8">
            <div className="h-6 w-24 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            <div className="mt-4 h-9 w-3/4 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            <div className="mt-4 h-4 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            <div className="mt-2 h-4 w-5/6 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
            <div className="mt-6 h-20 w-full animate-pulse rounded-2xl bg-muted/70 motion-reduce:animate-none" />
            <div className="mt-6 h-16 w-full animate-pulse rounded-2xl bg-muted/70 motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <div aria-hidden className="lg:col-span-5">
        <div className="rounded-[2rem] border border-border/80 bg-card p-6 shadow-sm shadow-pizza-charcoal/5 sm:p-7">
          <div className="h-6 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="mt-4 h-8 w-3/4 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="mt-3 h-4 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />

          <div className="mt-6 space-y-5">
            <div>
              <div className="h-4 w-28 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-11 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div>
              <div className="h-4 w-32 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-25 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div>
              <div className="h-4 w-36 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="mt-2 h-25 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
