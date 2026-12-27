"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronDown,
  CircleAlert,
  Clock,
  Crown,
  DollarSign,
  ImagePlus,
  LoaderCircle,
  MapPin,
  Pizza,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/auth/field-error";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import { pizzaCategories, type CategorySlug } from "@/lib/categories";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  ImgBbError,
  MAX_IMAGE_BYTES,
  uploadImageToImgBB,
  validateImageFile,
} from "@/lib/imgbb";
import { routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import {
  FREE_PLAN_LIMIT_FALLBACK_MESSAGE,
  FREE_PLAN_MENU_LIMIT,
  MENU_ITEM_LIMITS,
  isFreePlanLimitError,
  normalizeSubscriptionPlan,
  validateMenuItemDescription,
  validateMenuItemLocation,
  validateMenuItemName,
  validateMenuItemPrice,
} from "@/lib/vendor";
import { getDisplayName } from "@/types/auth";
import type { CreateMenuItemInput } from "@/types/vendor";

/* -------------------------------------------------------------------------- */
/*                              Form field types                              */
/* -------------------------------------------------------------------------- */

type TextField = "name" | "category" | "description" | "price" | "location";
type FieldName = TextField | "image";

type FieldErrors = Partial<Record<FieldName, string>>;
type TouchedFields = Partial<Record<FieldName, boolean>>;

type SubmitStage = "idle" | "uploading" | "submitting";

interface UploadedImage {
  file: File;
  url: string;
}

interface SelectOption {
  value: CategorySlug;
  label: string;
}

const FIELD_IDS: Record<FieldName, string> = {
  name: "item-name",
  category: "item-category",
  description: "item-description",
  price: "item-price",
  location: "item-location",
  image: "item-image-button",
};

const CATEGORY_OPTIONS: SelectOption[] = pizzaCategories.map(
  ({ slug, label }) => ({ value: slug, label })
);

const inputClass =
  "h-11 rounded-xl border-input bg-background/70 px-3.5 text-base text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const selectClass = cn(
  inputClass,
  "w-full appearance-none pr-10 font-medium aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20"
);

const textareaClass =
  "w-full min-h-[7rem] resize-y rounded-xl border border-input bg-background/70 px-3.5 py-3 text-base leading-relaxed text-foreground shadow-xs transition-colors outline-none placeholder:text-muted-foreground/60 hover:border-pizza-orange/45 focus-visible:border-pizza-orange focus-visible:ring-2 focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-base font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60 disabled:opacity-70";

const secondaryActionClass =
  "h-12 rounded-full border-border bg-card px-6 text-base font-semibold text-foreground hover:bg-secondary";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getTextFieldError(field: TextField, value: string): string | undefined {
  if (field === "name") return validateMenuItemName(value);
  if (field === "category") {
    if (!value) return "Category is required.";
    if (!CATEGORY_OPTIONS.some((option) => option.value === value)) {
      return "Choose one of the six menu categories.";
    }
    return undefined;
  }
  if (field === "description") return validateMenuItemDescription(value);
  if (field === "price") return validateMenuItemPrice(value).error;
  return validateMenuItemLocation(value);
}

/* -------------------------------------------------------------------------- */
/*                                Add item form                               */
/* -------------------------------------------------------------------------- */

export function VendorAddItemForm() {
  const router = useRouter();
  const { user } = useAuth();

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<TouchedFields>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [planLimitError, setPlanLimitError] = useState<string | null>(null);

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | undefined>();
  const [isDragging, setIsDragging] = useState(false);
  // Reuse a successful ImgBB upload when only the menu API call failed.
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(
    null
  );

  const [stage, setStage] = useState<SubmitStage>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const isSubmitting = stage !== "idle";

  // Abort any in-flight ImgBB upload if the page unmounts.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      uploadAbortRef.current?.abort();
    };
  }, []);

  // Release the local object URL when the preview changes or the form unmounts.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const plan = normalizeSubscriptionPlan(user?.subscriptionPlan);
  const isPremium = plan === "premium";
  const displayName = user ? getDisplayName(user) : "";
  const kitchenName =
    user?.businessName?.trim() || displayName || "your kitchen";

  const priceResult = useMemo(() => validateMenuItemPrice(price), [price]);
  const selectedCategory = CATEGORY_OPTIONS.find(
    (option) => option.value === category
  );

  const fieldValues: Record<TextField, string> = {
    name,
    category,
    description,
    price,
    location,
  };
  const setFieldValue: Record<
    TextField,
    React.Dispatch<React.SetStateAction<string>>
  > = {
    name: setName,
    category: setCategory,
    description: setDescription,
    price: setPrice,
    location: setLocation,
  };

  const handleTextChange =
    (field: TextField) =>
    (
      event: ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => {
      const value = event.target.value;
      setFieldValue[field](value);

      if (formError) setFormError(null);
      if (planLimitError) setPlanLimitError(null);

      if (touched[field] || errors[field]) {
        setErrors((previous) => ({
          ...previous,
          [field]: getTextFieldError(field, value),
        }));
      }
    };

  const handleBlur = (field: TextField) => () => {
    setTouched((previous) => ({ ...previous, [field]: true }));
    setErrors((previous) => ({
      ...previous,
      [field]: getTextFieldError(field, fieldValues[field]),
    }));
  };

  const handleImageSelect = (file: File | null | undefined) => {
    if (!file || isSubmitting) return;

    setTouched((previous) => ({ ...previous, image: true }));

    const fileError = validateImageFile(file);
    if (fileError) {
      setImageError(fileError);
      setErrors((previous) => ({ ...previous, image: fileError }));
      toast.error("That image won't work", { description: fileError });
      return;
    }

    setImageError(undefined);
    setErrors((previous) => ({ ...previous, image: undefined }));
    setFormError(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUploadedImage(null);
    setUploadProgress(0);
    setIsDragging(false);
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset so picking the same file again still fires `change`.
    event.target.value = "";
    handleImageSelect(file);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isSubmitting) return;
    handleImageSelect(event.dataTransfer.files?.[0]);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!isSubmitting) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const removeImage = () => {
    if (isSubmitting) return;
    setImageFile(null);
    setPreviewUrl(null);
    setImageError(undefined);
    setUploadedImage(null);
    setUploadProgress(0);
    setErrors((previous) => ({ ...previous, image: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const validateAllFields = (): FieldErrors => {
    const nextErrors: FieldErrors = {};

    for (const field of [
      "name",
      "category",
      "description",
      "price",
      "location",
    ] as const) {
      const error = getTextFieldError(field, fieldValues[field]);
      if (error) nextErrors[field] = error;
    }

    if (!imageFile) {
      nextErrors.image = "Item image is required.";
    } else {
      const fileError = validateImageFile(imageFile);
      if (fileError) nextErrors.image = fileError;
    }

    return nextErrors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateAllFields();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setImageError(nextErrors.image);
      setTouched({
        name: true,
        category: true,
        description: true,
        price: true,
        location: true,
        image: true,
      });
      setFormError(null);
      setPlanLimitError(null);
      toast.error("Please fix the highlighted fields", {
        description: "A few item details still need your attention.",
      });
      const firstInvalidField = (
        ["name", "category", "description", "price", "location", "image"] as const
      ).find((field) => nextErrors[field]);
      if (firstInvalidField) {
        document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      }
      return;
    }

    const parsedPrice = validateMenuItemPrice(price).value;
    if (parsedPrice === undefined || !imageFile) return;

    setErrors({});
    setImageError(undefined);
    setFormError(null);
    setPlanLimitError(null);

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    let succeeded = false;

    try {
      let imageUrl: string;

      if (uploadedImage && uploadedImage.file === imageFile) {
        imageUrl = uploadedImage.url;
        setStage("submitting");
      } else {
        setStage("uploading");
        setUploadProgress(0);
        imageUrl = await uploadImageToImgBB(imageFile, {
          signal: controller.signal,
          onProgress: (percent) => {
            if (mountedRef.current) setUploadProgress(percent);
          },
        });
        if (!mountedRef.current) return;
        setUploadedImage({ file: imageFile, url: imageUrl });
        setUploadProgress(100);
        setStage("submitting");
      }

      const payload: CreateMenuItemInput = {
        name: name.trim(),
        category,
        description: description.trim(),
        price: parsedPrice,
        location: location.trim(),
        image: imageUrl,
      };

      await api.post<{ message?: string }>("/api/vendor/menu", payload, {
        signal: controller.signal,
      });
      if (!mountedRef.current) return;

      succeeded = true;
      toast.success("Menu item submitted for approval!", {
        description: `${payload.name} is now pending review and will appear on the menu once approved.`,
      });
      router.push(routes.vendorDashboard);
      router.refresh();
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (!mountedRef.current) return;

      if (error instanceof ImgBbError) {
        setImageError(error.message);
        setErrors((previous) => ({ ...previous, image: error.message }));
        setTouched((previous) => ({ ...previous, image: true }));
        toast.error("Couldn't upload the item image", {
          description: error.message,
        });
      } else if (isFreePlanLimitError(error)) {
        const message =
          error instanceof ApiError && error.message
            ? error.message
            : FREE_PLAN_LIMIT_FALLBACK_MESSAGE;
        setPlanLimitError(message);
        toast.error("Free plan limit reached", {
          description: `Upgrade to Premium to add more than ${FREE_PLAN_MENU_LIMIT} menu items.`,
        });
        requestAnimationFrame(() => {
          document
            .getElementById("plan-limit-error")
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        });
      } else {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "We couldn't add your menu item right now. Please try again.";
        setFormError(message);
        toast.error("Couldn't add menu item", { description: message });
      }
    } finally {
      uploadAbortRef.current = null;
      if (!succeeded && mountedRef.current) {
        setStage("idle");
        setUploadProgress(0);
      }
    }
  };

  const submitLabel =
    stage === "uploading"
      ? `Uploading image… ${uploadProgress}%`
      : stage === "submitting"
        ? "Adding menu item…"
        : "Add Menu Item";

  return (
    <div className="mx-auto max-w-6xl">
      {/* Page heading */}
      <header className="min-w-0">
        <Link
          href={routes.vendorDashboard}
          className="inline-flex items-center gap-1.5 rounded-full px-1 py-0.5 text-xs font-bold tracking-wide text-muted-foreground transition-colors hover:text-pizza-red focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
        >
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to Overview
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
              <Store className="size-3.5 text-pizza-orange" aria-hidden />
              Vendor Dashboard
            </p>
            <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
              Add Menu Item
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Add a new dish to {kitchenName}&apos;s menu. Every submission is
              reviewed by our team before it appears on Browse Menu.
            </p>
          </div>
        </div>
      </header>

      <div className="mt-8 grid gap-6 xl:grid-cols-12 xl:items-start">
        {/* Form card */}
        <section
          aria-labelledby="add-item-form-heading"
          className="min-w-0 rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6 lg:p-8 xl:col-span-8"
        >
          <div className="flex items-start gap-3.5 border-b border-border/70 pb-5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pizza-red/10 text-pizza-red ring-1 ring-pizza-red/20">
              <Plus className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <h2
                id="add-item-form-heading"
                className="font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal"
              >
                Menu Item Details
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                All fields are required. Fill in the dish details and upload a
                photo.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-6 space-y-5"
            data-submit-stage={stage}
          >
            {formError ? (
              <div
                id="add-item-form-error"
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <div className="min-w-0">
                  <p className="font-bold">Couldn&apos;t add this menu item</p>
                  <p className="mt-0.5 leading-relaxed">{formError}</p>
                </div>
              </div>
            ) : null}

            {planLimitError ? (
              <div
                id="plan-limit-error"
                role="alert"
                data-error="plan-limit"
                className="rounded-2xl border border-pizza-orange/40 bg-gradient-to-br from-pizza-orange/10 via-card to-pizza-cheese/20 p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-pizza-orange/20 to-pizza-cheese/35 text-[#b45309] ring-1 ring-pizza-orange/30">
                    <Crown className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg font-extrabold tracking-tight text-pizza-charcoal">
                      Free plan limit reached
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {planLimitError}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      Your details are still in the form — upgrade to Premium
                      for unlimited menu items, then submit this dish again.
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-3">
                      <Link
                        href={routes.checkout}
                        id="plan-limit-upgrade"
                        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-pizza-red px-5 text-sm font-bold text-white shadow-md shadow-pizza-red/20 transition-colors hover:bg-pizza-red-dark focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60"
                      >
                        <Crown className="size-4" aria-hidden />
                        Upgrade to Premium
                        <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Item Name */}
            <div>
              <Label
                htmlFor="item-name"
                className="mb-1.5 text-sm font-semibold text-foreground"
              >
                Item Name <span className="text-pizza-red">*</span>
              </Label>
              <div className="relative">
                <UtensilsCrossed
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="item-name"
                  name="name"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Truffle Burrata Pie"
                  value={name}
                  onChange={handleTextChange("name")}
                  onBlur={handleBlur("name")}
                  required
                  maxLength={MENU_ITEM_LIMITS.name}
                  aria-required="true"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "item-name-error" : undefined}
                  disabled={isSubmitting}
                  className={cn(inputClass, "pl-10")}
                />
              </div>
              {errors.name ? (
                <FieldError id="item-name-error" message={errors.name} />
              ) : null}
            </div>

            {/* Category + Price */}
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="min-w-0">
                <Label
                  htmlFor="item-category"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Category <span className="text-pizza-red">*</span>
                </Label>
                <div className="relative">
                  <Pizza
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <select
                    id="item-category"
                    name="category"
                    value={category}
                    onChange={handleTextChange("category")}
                    onBlur={handleBlur("category")}
                    required
                    aria-required="true"
                    aria-invalid={errors.category ? true : undefined}
                    aria-describedby={
                      errors.category ? "item-category-error" : undefined
                    }
                    disabled={isSubmitting}
                    className={cn(selectClass, "pl-10")}
                  >
                    <option value="" disabled>
                      Select a category
                    </option>
                    {CATEGORY_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                </div>
                {errors.category ? (
                  <FieldError
                    id="item-category-error"
                    message={errors.category}
                  />
                ) : null}
              </div>

              <div className="min-w-0">
                <Label
                  htmlFor="item-price"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Price <span className="text-pizza-red">*</span>
                </Label>
                <div className="relative">
                  <DollarSign
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="item-price"
                    name="price"
                    type="number"
                    inputMode="decimal"
                    autoComplete="off"
                    placeholder="16.99"
                    min="0.01"
                    max={MENU_ITEM_LIMITS.price}
                    step="0.01"
                    value={price}
                    onChange={handleTextChange("price")}
                    onBlur={handleBlur("price")}
                    onWheel={(event) => event.currentTarget.blur()}
                    required
                    aria-required="true"
                    aria-invalid={errors.price ? true : undefined}
                    aria-describedby={
                      errors.price ? "item-price-error" : "item-price-hint"
                    }
                    disabled={isSubmitting}
                    className={cn(inputClass, "pl-10")}
                  />
                </div>
                <p
                  id="item-price-hint"
                  className="mt-1.5 text-xs text-muted-foreground"
                >
                  USD, up to $10,000.
                </p>
                {errors.price ? (
                  <FieldError id="item-price-error" message={errors.price} />
                ) : null}
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <Label
                  htmlFor="item-description"
                  className="text-sm font-semibold text-foreground"
                >
                  Description <span className="text-pizza-red">*</span>
                </Label>
                <span
                  className="text-xs text-muted-foreground tabular-nums"
                  aria-hidden
                >
                  {description.length}/{MENU_ITEM_LIMITS.description}
                </span>
              </div>
              <textarea
                id="item-description"
                name="description"
                rows={4}
                placeholder="Describe the crust, toppings and what makes this dish special."
                value={description}
                onChange={handleTextChange("description")}
                onBlur={handleBlur("description")}
                required
                maxLength={MENU_ITEM_LIMITS.description}
                aria-required="true"
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={
                  errors.description
                    ? "item-description-error"
                    : "item-description-hint"
                }
                disabled={isSubmitting}
                className={cn(
                  textareaClass,
                  errors.description && "border-destructive"
                )}
              />
              <p
                id="item-description-hint"
                className="mt-1.5 text-xs text-muted-foreground"
              >
                Shown to customers on the menu and item details page.
              </p>
              {errors.description ? (
                <FieldError
                  id="item-description-error"
                  message={errors.description}
                />
              ) : null}
            </div>

            {/* Location */}
            <div>
              <Label
                htmlFor="item-location"
                className="mb-1.5 text-sm font-semibold text-foreground"
              >
                Location <span className="text-pizza-red">*</span>
              </Label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="item-location"
                  name="location"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Little Italy, New York"
                  value={location}
                  onChange={handleTextChange("location")}
                  onBlur={handleBlur("location")}
                  required
                  maxLength={MENU_ITEM_LIMITS.location}
                  aria-required="true"
                  aria-invalid={errors.location ? true : undefined}
                  aria-describedby={
                    errors.location
                      ? "item-location-error"
                      : "item-location-hint"
                  }
                  disabled={isSubmitting}
                  className={cn(inputClass, "pl-10")}
                />
              </div>
              <p
                id="item-location-hint"
                className="mt-1.5 text-xs text-muted-foreground"
              >
                Neighborhood and city where customers can find this item.
              </p>
              {errors.location ? (
                <FieldError
                  id="item-location-error"
                  message={errors.location}
                />
              ) : null}
            </div>

            {/* Required image upload (ImgBB) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <Label
                  htmlFor="item-image"
                  className="text-sm font-semibold text-foreground"
                >
                  Item Image <span className="text-pizza-red">*</span>
                </Label>
                <span className="text-xs font-medium text-muted-foreground">
                  Required
                </span>
              </div>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "rounded-2xl border border-dashed transition-all",
                  isDragging
                    ? "border-pizza-orange bg-pizza-orange/5 ring-3 ring-pizza-orange/15"
                    : "border-input bg-muted/30",
                  (imageError || errors.image) && "border-destructive/60"
                )}
              >
                <input
                  ref={fileInputRef}
                  id="item-image"
                  name="image"
                  type="file"
                  accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
                  onChange={handleFileInputChange}
                  disabled={isSubmitting}
                  tabIndex={-1}
                  aria-hidden="true"
                  aria-describedby={
                    errors.image
                      ? "item-image-hint item-image-error"
                      : "item-image-hint"
                  }
                  className="sr-only"
                />

                {previewUrl && imageFile ? (
                  <div className="p-3.5 sm:p-4">
                    <div className="flex items-center gap-3.5 sm:gap-4">
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border border-border bg-muted ring-2 ring-pizza-orange/25 sm:size-24">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewUrl}
                          alt="Selected menu item preview"
                          className="size-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p
                          title={imageFile.name}
                          className="truncate text-sm font-semibold text-foreground"
                        >
                          {imageFile.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {formatFileSize(imageFile.size)}
                          {uploadedImage?.file === imageFile ? (
                            <>
                              {" · "}
                              <span className="inline-flex items-center gap-1 font-semibold text-pizza-basil">
                                <Check className="size-3" aria-hidden />
                                Uploaded to ImgBB
                              </span>
                            </>
                          ) : (
                            " · JPG, PNG, WEBP or GIF"
                          )}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            id="item-image-button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isSubmitting}
                            aria-describedby={
                              errors.image
                                ? "item-image-hint item-image-error"
                                : "item-image-hint"
                            }
                            className="h-8 rounded-full border-border bg-card px-3 text-xs font-semibold"
                          >
                            <RefreshCw className="size-3.5" aria-hidden />
                            Change image
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={removeImage}
                            disabled={isSubmitting}
                            className="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden />
                            Remove
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="item-image-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isSubmitting}
                    aria-describedby={
                      errors.image
                        ? "item-image-hint item-image-error"
                        : "item-image-hint"
                    }
                    className="group flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl px-4 py-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span className="flex size-11 items-center justify-center rounded-full bg-pizza-orange/10 text-pizza-orange transition-transform group-hover:-translate-y-0.5">
                      <ImagePlus className="size-5" aria-hidden />
                    </span>
                    <span className="text-sm font-semibold text-foreground">
                      Click to upload{" "}
                      <span className="font-normal text-muted-foreground">
                        or drag and drop
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      JPG, PNG, WEBP or GIF · up to{" "}
                      {Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB
                    </span>
                  </button>
                )}
              </div>

              <p
                id="item-image-hint"
                className="mt-1.5 text-xs text-muted-foreground"
              >
                Required. Uploaded securely to ImgBB and shown on your menu.
              </p>
              <FieldError id="item-image-error" message={errors.image} />

              {/* Upload progress */}
              {stage === "uploading" ? (
                <div
                  data-upload-panel
                  className="mt-3 rounded-xl border border-pizza-orange/25 bg-pizza-orange/[0.06] px-3.5 py-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-pizza-charcoal">
                    <span className="flex items-center gap-1.5">
                      <LoaderCircle
                        className="size-3.5 animate-spin text-pizza-orange"
                        aria-hidden
                      />
                      Uploading image to ImgBB
                    </span>
                    <span
                      data-upload-progress={uploadProgress}
                      className="tabular-nums"
                    >
                      {uploadProgress}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Item image upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={uploadProgress}
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-pizza-orange/15"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pizza-orange to-pizza-red transition-[width] duration-200 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
                    {uploadProgress >= 100
                      ? "Finishing the ImgBB upload…"
                      : "Keep this page open while your image uploads."}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Actions */}
            <div className="flex flex-col-reverse gap-3 border-t border-border/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <Button
                asChild
                variant="outline"
                size="lg"
                className={secondaryActionClass}
              >
                <Link href={routes.vendorDashboard}>Cancel</Link>
              </Button>
              <Button
                type="submit"
                size="lg"
                id="add-item-submit"
                disabled={isSubmitting}
                className={cn(primaryActionClass, "sm:min-w-52")}
              >
                {isSubmitting ? (
                  <LoaderCircle
                    className="size-4.5 animate-spin"
                    aria-hidden
                  />
                ) : (
                  <Plus className="size-4.5" aria-hidden />
                )}
                {submitLabel}
              </Button>
            </div>
          </form>
        </section>

        {/* Preview + guidance */}
        <aside className="min-w-0 space-y-5 xl:sticky xl:top-24 xl:col-span-4">
          <section
            aria-labelledby="item-preview-heading"
            className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-pizza-orange/15 via-pizza-cream to-pizza-red/10">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Live preview of the selected item image"
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-pizza-orange">
                  <Pizza className="size-12" aria-hidden />
                  <span className="text-xs font-bold tracking-[0.14em] uppercase">
                    Image preview
                  </span>
                </div>
              )}
              {selectedCategory ? (
                <span className="absolute top-3 left-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 truncate rounded-full border border-white/40 bg-card/90 px-3 py-1 text-[0.6875rem] font-bold tracking-wide text-pizza-red shadow-sm backdrop-blur-sm">
                  <Pizza className="size-3 shrink-0" aria-hidden />
                  <span className="truncate">{selectedCategory.label}</span>
                </span>
              ) : null}
            </div>
            <div className="p-5">
              <p className="text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-orange uppercase">
                Live Preview
              </p>
              <h2
                id="item-preview-heading"
                className="mt-1 font-heading text-xl font-extrabold tracking-tight break-words text-pizza-charcoal"
              >
                {name.trim() || "Your new dish"}
              </h2>
              <p className="mt-2 line-clamp-3 min-h-10 text-sm leading-relaxed text-muted-foreground">
                {description.trim() ||
                  "Your description will appear here as you type."}
              </p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-3.5">
                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="size-3.5 shrink-0" aria-hidden />
                  <span className="truncate">
                    {location.trim() || "Location"}
                  </span>
                </span>
                <span className="shrink-0 font-heading text-lg font-extrabold text-pizza-charcoal">
                  {priceResult.value !== undefined
                    ? usdFormatter.format(priceResult.value)
                    : "$0.00"}
                </span>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="add-item-next-heading"
            className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04]"
          >
            <h2
              id="add-item-next-heading"
              className="font-heading text-base font-extrabold tracking-tight text-pizza-charcoal"
            >
              What happens next?
            </h2>
            <ol className="mt-3.5 space-y-3">
              {[
                {
                  icon: Clock,
                  title: "Pending review",
                  description:
                    "Your dish is saved with a pending status while our team checks it.",
                },
                {
                  icon: ShieldCheck,
                  title: "Admin approval",
                  description:
                    "We review the photo, description and pricing for quality.",
                },
                {
                  icon: BadgeCheck,
                  title: "Live on the menu",
                  description:
                    "Once approved, customers can find and order it on Browse Menu.",
                },
              ].map(({ icon: Icon, title, description }, index) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-pizza-orange/10 text-pizza-orange ring-1 ring-pizza-orange/20">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-pizza-charcoal">
                      <span className="mr-1 text-pizza-orange">
                        {index + 1}.
                      </span>
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-4 rounded-2xl border border-border/70 bg-muted/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[0.6875rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  {isPremium ? (
                    <Crown className="size-3.5 text-pizza-orange" aria-hidden />
                  ) : (
                    <Sparkles
                      className="size-3.5 text-pizza-orange"
                      aria-hidden
                    />
                  )}
                  {isPremium ? "Premium plan" : "Free plan"}
                </span>
                {!isPremium ? (
                  <Link
                    href={routes.checkout}
                    className="rounded-sm text-xs font-bold text-pizza-red underline-offset-4 transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/60"
                  >
                    Upgrade
                  </Link>
                ) : null}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {isPremium
                  ? "Unlimited menu items included with Premium."
                  : `Up to ${FREE_PLAN_MENU_LIMIT} menu items included. Upgrade for unlimited listings.`}
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
