"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  CircleAlert,
  Crown,
  ImagePlus,
  LoaderCircle,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UserCog,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/auth/field-error";
import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError } from "@/lib/api";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  ImgBbError,
  MAX_IMAGE_BYTES,
  uploadImageToImgBB,
  validateImageFile,
} from "@/lib/imgbb";
import { roleLabels, routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import { normalizeSubscriptionPlan } from "@/lib/vendor";
import {
  getDisplayName,
  getInitials,
  normalizeUserRole,
  type AuthUser,
  type UserRole,
} from "@/types/auth";

type SaveStage = "idle" | "uploading" | "saving";

interface UploadedImage {
  file: File;
  url: string;
}

const roleBadgeStyles: Record<UserRole, string> = {
  customer: "border-pizza-orange/25 bg-pizza-orange/12 text-[#b45309]",
  vendor: "border-pizza-basil/25 bg-pizza-basil/12 text-[#276749]",
  admin: "border-pizza-red/25 bg-pizza-red/10 text-pizza-red-dark",
};

const inputClass =
  "h-11 rounded-xl border-input bg-background/70 px-3.5 text-base text-foreground placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm";

const primaryActionClass =
  "h-12 rounded-full bg-pizza-red px-6 text-sm font-bold text-white shadow-lg shadow-pizza-red/25 hover:bg-pizza-red-dark focus-visible:border-pizza-orange-light focus-visible:ring-4 focus-visible:ring-pizza-orange-light/60 disabled:opacity-70";

const expiryFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

function formatExpiry(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return expiryFormatter.format(date);
}

function validateName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Full name is required.";
  if (trimmed.length < 2) return "Full name must be at least 2 characters.";
  if (trimmed.length > 80) return "Full name must be 80 characters or fewer.";
  return undefined;
}

function validateBusinessName(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length > 100) {
    return "Business name must be 100 characters or fewer.";
  }
  return undefined;
}

export function ProfileSettings() {
  const { user, setUser } = useAuth();

  if (!user) return null;

  return (
    <ProfileSettingsForm
      key={user.id}
      user={user}
      onUpdated={(updatedUser) => setUser(updatedUser)}
    />
  );
}

function ProfileSettingsForm({
  user,
  onUpdated,
}: {
  user: AuthUser;
  onUpdated: (nextUser: AuthUser) => void;
}) {
  const role = normalizeUserRole(user.role);
  const isVendor = role === "vendor";
  const plan = normalizeSubscriptionPlan(user.subscriptionPlan);
  const isPremium = plan === "premium";
  const formattedExpiry = formatExpiry(user.subscriptionExpiresAt);

  const [name, setName] = useState(user.name ?? "");
  const [businessName, setBusinessName] = useState(user.businessName ?? "");

  const [nameError, setNameError] = useState<string | undefined>();
  const [businessNameError, setBusinessNameError] = useState<
    string | undefined
  >();
  const [imageError, setImageError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState<string | null>(null);
  const [removeCurrentImage, setRemoveCurrentImage] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<UploadedImage | null>(
    null
  );

  const [stage, setStage] = useState<SaveStage>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  const isBusy = stage !== "idle";

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!newPreviewUrl) return;
    return () => URL.revokeObjectURL(newPreviewUrl);
  }, [newPreviewUrl]);

  const handleImageSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || isBusy) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      setImageError(validationError);
      toast.error("That image won't work", { description: validationError });
      return;
    }

    setImageError(undefined);
    setFormError(null);
    setNewImageFile(file);
    setNewPreviewUrl(URL.createObjectURL(file));
    setRemoveCurrentImage(false);
    setUploadedImage(null);
    setUploadProgress(0);
  };

  const handleClearImage = () => {
    if (isBusy) return;
    setNewImageFile(null);
    setNewPreviewUrl(null);
    setUploadedImage(null);
    setUploadProgress(0);
    setImageError(undefined);
    if (user.image) {
      setRemoveCurrentImage(true);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRestoreImage = () => {
    if (isBusy) return;
    setNewImageFile(null);
    setNewPreviewUrl(null);
    setUploadedImage(null);
    setUploadProgress(0);
    setImageError(undefined);
    setRemoveCurrentImage(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    const nextNameError = validateName(name);
    const nextBusinessError = isVendor
      ? validateBusinessName(businessName)
      : undefined;

    if (nextNameError || nextBusinessError) {
      setNameError(nextNameError);
      setBusinessNameError(nextBusinessError);
      toast.error("Please fix the highlighted fields");
      if (nextNameError) {
        document.getElementById("profile-name")?.focus();
      } else if (nextBusinessError) {
        document.getElementById("profile-business-name")?.focus();
      }
      return;
    }

    setNameError(undefined);
    setBusinessNameError(undefined);
    setImageError(undefined);
    setFormError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let imagePayload: string | null | undefined = undefined;

      if (newImageFile) {
        if (uploadedImage && uploadedImage.file === newImageFile) {
          imagePayload = uploadedImage.url;
          setStage("saving");
        } else {
          setStage("uploading");
          setUploadProgress(0);
          const hostedUrl = await uploadImageToImgBB(newImageFile, {
            signal: controller.signal,
            onProgress: (percent) => {
              if (mountedRef.current) setUploadProgress(percent);
            },
          });
          if (!mountedRef.current) return;
          setUploadedImage({ file: newImageFile, url: hostedUrl });
          setUploadProgress(100);
          imagePayload = hostedUrl;
          setStage("saving");
        }
      } else if (removeCurrentImage) {
        imagePayload = null;
        setStage("saving");
      } else {
        setStage("saving");
      }

      // Strictly only send editable fields — never role, isBlocked, or subscriptionPlan.
      const body: Record<string, unknown> = {
        name: name.trim(),
      };
      if (imagePayload !== undefined) {
        body.image = imagePayload;
      }
      if (isVendor) {
        body.businessName = businessName.trim();
      }

      const response = await api.patch<{
        user?: AuthUser | null;
        message?: string;
      }>("/api/profile", body, { signal: controller.signal });
      if (!mountedRef.current) return;

      if (response?.user) {
        onUpdated(response.user);
      } else {
        // Fallback: preserve all server-authoritative read-only fields untouched.
        onUpdated({
          ...user,
          name: name.trim(),
          ...(imagePayload !== undefined ? { image: imagePayload } : {}),
          ...(isVendor ? { businessName: businessName.trim() } : {}),
        });
      }

      setNewImageFile(null);
      setNewPreviewUrl(null);
      setRemoveCurrentImage(false);
      setUploadedImage(null);

      toast.success("Profile updated!", {
        description: "Your account details have been saved.",
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      if (!mountedRef.current) return;

      if (error instanceof ImgBbError) {
        setImageError(error.message);
        toast.error("Couldn't upload profile photo", {
          description: error.message,
        });
      } else {
        let message =
          "We couldn't update your profile right now. Please try again.";
        if (error instanceof ApiError) {
          message = error.message || message;
        } else if (error instanceof Error && error.message) {
          message = error.message;
        }
        setFormError(message);
        toast.error("Couldn't save profile", { description: message });
      }
    } finally {
      abortRef.current = null;
      if (mountedRef.current) {
        setStage("idle");
        setUploadProgress(0);
      }
    }
  };

  const activeAvatarSrc =
    newPreviewUrl ?? (removeCurrentImage ? null : user.image ?? null);
  const displayName = getDisplayName(user);
  const submitLabel =
    stage === "uploading"
      ? `Uploading photo… ${uploadProgress}%`
      : stage === "saving"
        ? "Saving changes…"
        : "Save Changes";

  return (
    <div className="mx-auto max-w-5xl">
      <header className="min-w-0">
        <p className="inline-flex items-center gap-2 rounded-full border border-pizza-orange/25 bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-red uppercase">
          <UserCog className="size-3.5 text-pizza-orange" aria-hidden />
          Account Settings
        </p>
        <h1 className="mt-3 font-heading text-3xl font-extrabold tracking-tight text-pizza-charcoal sm:text-4xl">
          Profile Settings
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Update your display name, profile photo
          {isVendor ? ", and kitchen name" : ""}. Security and plan fields are
          managed by the server and shown as read-only.
        </p>
      </header>

      <div className="mt-8 grid gap-6 xl:grid-cols-12 xl:items-start">
        {/* Editable form */}
        <section
          aria-labelledby="profile-form-heading"
          className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6 lg:p-8 xl:col-span-7"
        >
          <h2
            id="profile-form-heading"
            className="border-b border-border/70 pb-4 font-heading text-xl font-extrabold tracking-tight text-pizza-charcoal"
          >
            Personal Information
          </h2>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
              >
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>{formError}</span>
              </div>
            ) : null}

            {/* Avatar upload */}
            <div>
              <Label
                htmlFor="profile-image-input"
                className="mb-2 text-sm font-semibold text-foreground"
              >
                Profile Photo <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>

              <input
                ref={fileInputRef}
                id="profile-image-input"
                type="file"
                accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
                onChange={handleImageSelect}
                disabled={isBusy}
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
              />

              <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-input bg-muted/30 p-4 sm:flex-row sm:items-center">
                <Avatar className="size-16 shrink-0 ring-2 ring-pizza-orange/25 sm:size-18">
                  {activeAvatarSrc ? (
                    <AvatarImage
                      src={activeAvatarSrc}
                      alt={displayName}
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <AvatarFallback className="bg-pizza-red text-lg font-bold text-white">
                    {getInitials(name.trim() || displayName)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">
                    {newImageFile
                      ? newImageFile.name
                      : removeCurrentImage
                        ? "Photo will be removed on save"
                        : user.image
                          ? "Current profile photo"
                          : "No photo uploaded yet"}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    JPG, PNG, WEBP or GIF · up to{" "}
                    {Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB · hosted on
                    ImgBB
                  </p>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isBusy}
                      className="h-8 rounded-full border-border bg-card px-3 text-xs font-semibold"
                    >
                      {activeAvatarSrc ? (
                        <RefreshCw className="size-3.5" aria-hidden />
                      ) : (
                        <ImagePlus className="size-3.5" aria-hidden />
                      )}
                      {activeAvatarSrc ? "Change photo" : "Upload photo"}
                    </Button>
                    {activeAvatarSrc ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleClearImage}
                        disabled={isBusy}
                        className="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Remove
                      </Button>
                    ) : removeCurrentImage || newImageFile ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRestoreImage}
                        disabled={isBusy}
                        className="h-8 rounded-full px-3 text-xs font-semibold text-muted-foreground hover:bg-secondary"
                      >
                        Undo
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>

              <FieldError id="profile-image-error" message={imageError} />

              {stage === "uploading" ? (
                <div className="mt-3 rounded-xl border border-pizza-orange/25 bg-pizza-orange/[0.06] px-3.5 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-pizza-charcoal">
                    <span className="flex items-center gap-1.5">
                      <LoaderCircle
                        className="size-3.5 animate-spin text-pizza-orange"
                        aria-hidden
                      />
                      Uploading photo to ImgBB
                    </span>
                    <span className="tabular-nums">{uploadProgress}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Profile photo upload progress"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={uploadProgress}
                    className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-pizza-orange/15"
                  >
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pizza-orange to-pizza-red transition-[width] duration-200 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              ) : null}
            </div>

            {/* Name */}
            <div>
              <Label
                htmlFor="profile-name"
                className="mb-1.5 text-sm font-semibold text-foreground"
              >
                Full Name <span className="text-pizza-red">*</span>
              </Label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="profile-name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    if (nameError) setNameError(validateName(event.target.value));
                  }}
                  onBlur={() => setNameError(validateName(name))}
                  maxLength={80}
                  required
                  aria-invalid={nameError ? true : undefined}
                  aria-describedby={nameError ? "profile-name-error" : undefined}
                  disabled={isBusy}
                  className={cn(inputClass, "pl-10")}
                />
              </div>
              <FieldError id="profile-name-error" message={nameError} />
            </div>

            {/* Vendor Business Name */}
            {isVendor ? (
              <div>
                <Label
                  htmlFor="profile-business-name"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Business / Kitchen Name{" "}
                  <span className="font-normal text-muted-foreground">
                    (vendors only)
                  </span>
                </Label>
                <div className="relative">
                  <Store
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="profile-business-name"
                    name="businessName"
                    type="text"
                    placeholder="e.g. Bella Napoli Wood-Fired Pizza"
                    value={businessName}
                    onChange={(event) => {
                      setBusinessName(event.target.value);
                      if (businessNameError) {
                        setBusinessNameError(
                          validateBusinessName(event.target.value)
                        );
                      }
                    }}
                    onBlur={() =>
                      setBusinessNameError(validateBusinessName(businessName))
                    }
                    maxLength={100}
                    aria-invalid={businessNameError ? true : undefined}
                    aria-describedby={
                      businessNameError
                        ? "profile-business-name-error"
                        : "profile-business-name-hint"
                    }
                    disabled={isBusy}
                    className={cn(inputClass, "pl-10")}
                  />
                </div>
                <p
                  id="profile-business-name-hint"
                  className="mt-1.5 text-xs text-muted-foreground"
                >
                  Shown to customers on Browse Menu and order details.
                </p>
                <FieldError
                  id="profile-business-name-error"
                  message={businessNameError}
                />
              </div>
            ) : null}

            <div className="border-t border-border/70 pt-5">
              <Button
                type="submit"
                disabled={isBusy}
                className={cn(primaryActionClass, "w-full sm:w-auto sm:min-w-44")}
              >
                {isBusy ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Check className="size-4" aria-hidden />
                )}
                {submitLabel}
              </Button>
            </div>
          </form>
        </section>

        {/* Read-only account summary */}
        <aside
          aria-labelledby="account-readonly-heading"
          className="space-y-5 xl:col-span-5"
        >
          <section className="rounded-3xl border border-border/80 bg-card p-5 shadow-sm shadow-pizza-charcoal/[0.04] sm:p-6">
            <div className="flex items-center gap-2 border-b border-border/70 pb-4">
              <Lock className="size-4 text-pizza-orange" aria-hidden />
              <h2
                id="account-readonly-heading"
                className="font-heading text-lg font-extrabold tracking-tight text-pizza-charcoal"
              >
                Account Status (Read-Only)
              </h2>
            </div>

            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Email Address
                </dt>
                <dd className="mt-1 flex items-center gap-2 font-medium text-pizza-charcoal">
                  <Mail className="size-4 shrink-0 text-pizza-orange" aria-hidden />
                  <span className="break-all">{user.email}</span>
                </dd>
              </div>

              <div>
                <dt className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Role
                </dt>
                <dd className="mt-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                      roleBadgeStyles[role]
                    )}
                  >
                    <ShieldCheck className="size-3.5" aria-hidden />
                    {roleLabels[role]}
                  </span>
                </dd>
              </div>

              <div>
                <dt className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  Account Standing
                </dt>
                <dd className="mt-1.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                      user.isBlocked
                        ? "border-destructive/25 bg-destructive/10 text-destructive"
                        : "border-pizza-basil/25 bg-pizza-basil/10 text-[#276749]"
                    )}
                  >
                    {user.isBlocked ? (
                      <Ban className="size-3.5" aria-hidden />
                    ) : (
                      <CheckCircle2 className="size-3.5" aria-hidden />
                    )}
                    {user.isBlocked ? "Blocked" : "Active"}
                  </span>
                </dd>
              </div>

              {isVendor ? (
                <div>
                  <dt className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                    Subscription Plan
                  </dt>
                  <dd className="mt-1.5 space-y-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold",
                        isPremium
                          ? "border-pizza-orange/40 bg-pizza-orange/15 text-[#b45309]"
                          : "border-border bg-muted text-pizza-charcoal"
                      )}
                    >
                      {isPremium ? (
                        <Crown className="size-3.5" aria-hidden />
                      ) : (
                        <Sparkles
                          className="size-3.5 text-pizza-orange"
                          aria-hidden
                        />
                      )}
                      {isPremium ? "Premium" : "Free"}
                    </span>
                    {isPremium && formattedExpiry ? (
                      <p className="text-xs text-muted-foreground">
                        Valid through {formattedExpiry}
                      </p>
                    ) : null}
                    <div>
                      <Link
                        href={routes.vendorSubscription}
                        className="inline-flex items-center gap-1 text-xs font-bold text-pizza-red underline-offset-4 hover:text-pizza-red-dark hover:underline"
                      >
                        {isPremium ? "Manage Subscription" : "Upgrade to Premium"}
                        <ArrowRight className="size-3.5" aria-hidden />
                      </Link>
                    </div>
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
