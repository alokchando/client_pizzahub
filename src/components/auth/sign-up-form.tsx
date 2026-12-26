"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  CircleAlert,
  Eye,
  EyeOff,
  ImagePlus,
  LoaderCircle,
  Lock,
  Mail,
  Pizza,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  UserPlus,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { GoogleIcon } from "@/components/icons/google-icon";
import { useAuth } from "@/components/providers/auth-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  signInWithGoogle,
  signUpWithEmail,
  type EmailSignUpInput,
} from "@/lib/auth-client";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  ImgBbError,
  MAX_PROFILE_IMAGE_BYTES,
  uploadImageToImgBB,
  validateImageFile,
} from "@/lib/imgbb";
import { getDashboardHref, routes } from "@/lib/navigation";
import { cn } from "@/lib/utils";
import type { SignUpRole } from "@/types/auth";

/* -------------------------------------------------------------------------- */
/*                            Validation helpers                              */
/* -------------------------------------------------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type TextField = "name" | "email" | "password";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  image?: string;
  form?: string;
}

interface PasswordChecks {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
}

function getPasswordChecks(password: string): PasswordChecks {
  return {
    length: password.length >= 6,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
  };
}

function validateName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Full name is required.";
  if (trimmed.length < 2) return "Full name must be at least 2 characters.";
  if (trimmed.length > 80) return "Full name must be 80 characters or fewer.";
  return undefined;
}

function validateEmail(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Email is required.";
  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address, like you@example.com.";
  }
  return undefined;
}

function validatePassword(value: string): string | undefined {
  if (!value) return "Password is required.";

  const checks = getPasswordChecks(value);
  if (!checks.length) return "Password must be at least 6 characters.";
  if (!checks.uppercase && !checks.lowercase) {
    return "Password needs at least one uppercase and one lowercase letter.";
  }
  if (!checks.uppercase) {
    return "Password needs at least one uppercase letter.";
  }
  if (!checks.lowercase) {
    return "Password needs at least one lowercase letter.";
  }
  return undefined;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* -------------------------------------------------------------------------- */
/*                              Static content                                */
/* -------------------------------------------------------------------------- */

const benefits: {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    icon: ShoppingBag,
    title: "Order in seconds",
    description:
      "Save your favorites, reorder with a tap and track every pizza from oven to doorstep.",
  },
  {
    icon: Store,
    title: "Sell your own slices",
    description:
      "Vendors get a dedicated dashboard to manage their menu and incoming orders.",
  },
  {
    icon: ShieldCheck,
    title: "Safe & secure",
    description:
      "Your details stay protected, with simple and secure sign-in options.",
  },
];

const roleOptions: {
  value: SignUpRole;
  title: string;
  hint: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "customer",
    title: "Customer",
    hint: "I'm craving pizza",
    description:
      "Order from local kitchens, save favorites and track deliveries.",
    icon: ShoppingBag,
  },
  {
    value: "vendor",
    title: "Vendor",
    hint: "I sell pizza",
    description:
      "Manage your menu and incoming orders from a vendor dashboard.",
    icon: Store,
  },
];

/* -------------------------------------------------------------------------- */
/*                              Small components                              */
/* -------------------------------------------------------------------------- */

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-destructive"
    >
      <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
      <span>{message}</span>
    </p>
  );
}

/* -------------------------------------------------------------------------- */
/*                                Sign-up form                                */
/* -------------------------------------------------------------------------- */

export function SignUpForm() {
  const router = useRouter();
  const { setUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<SignUpRole>("customer");
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<TextField, boolean>>({
    name: false,
    email: false,
    password: false,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | undefined>();
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Server errors arrive while the fields are disabled; focus once they re-enable.
  const focusAfterSubmitRef = useRef<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<"idle" | "image" | "account">(
    "idle"
  );
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Release the local object URL when the preview changes or the form unmounts.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  // Move focus to an invalid field once a failed submission has re-enabled inputs.
  useEffect(() => {
    if (isSubmitting) return;
    const targetId = focusAfterSubmitRef.current;
    if (!targetId) return;
    focusAfterSubmitRef.current = null;
    document.getElementById(targetId)?.focus();
  }, [isSubmitting]);

  const passwordChecks = getPasswordChecks(password);
  const passwordRequirements: { key: keyof PasswordChecks; label: string }[] = [
    { key: "length", label: "At least 6 characters" },
    { key: "uppercase", label: "One uppercase letter" },
    { key: "lowercase", label: "One lowercase letter" },
  ];

  const validateField = (field: TextField, value: string) => {
    if (field === "name") return validateName(value);
    if (field === "email") return validateEmail(value);
    return validatePassword(value);
  };

  const handleTextChange =
    (field: TextField) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      if (field === "name") setName(value);
      else if (field === "email") setEmail(value);
      else setPassword(value);

      // Clear the server-side form error as soon as the visitor edits a field.
      if (errors.form) {
        setErrors((prev) => ({ ...prev, form: undefined }));
      }

      // Live-validate once the field has been blurred (or an error is showing).
      if (touched[field] || errors[field]) {
        const nextFieldError = validateField(field, value);
        setErrors((prev) => ({
          ...prev,
          [field]: nextFieldError,
        }));
      }
    };

  const handleBlur = (field: TextField) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = field === "name" ? name : field === "email" ? email : password;
    setErrors((prev) => ({
      ...prev,
      [field]: validateField(field, value),
    }));
  };

  const handleImageSelect = (file: File | null | undefined) => {
    if (!file) return;

    const fileError = validateImageFile(file);
    if (fileError) {
      setImageError(fileError);
      toast.error("That photo won't work", { description: fileError });
      return;
    }

    setImageError(undefined);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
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
    setImageFile(null);
    setPreviewUrl(null);
    setImageError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const applyAuthError = (error: {
    code?: string;
    message?: string;
    status?: number;
  }) => {
    const rawMessage = error.message?.trim() ?? "";
    const code = error.code ?? "";
    const lowerMessage = rawMessage.toLowerCase();

    const isDuplicateEmail =
      code === "USER_ALREADY_EXISTS" ||
      code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
      lowerMessage.includes("already exists") ||
      lowerMessage.includes("already registered");

    if (isDuplicateEmail) {
      const message =
        "An account with this email already exists. Try signing in instead.";
      setErrors((prev) => ({ ...prev, email: message, form: undefined }));
      setTouched((prev) => ({ ...prev, email: true }));
      focusAfterSubmitRef.current = "email";
      toast.error("That email is already registered", {
        description: "Sign in with your existing account, or use another email.",
      });
      return;
    }

    const isPasswordError =
      code.startsWith("PASSWORD") || lowerMessage.includes("password");
    if (isPasswordError) {
      const message =
        rawMessage || "That password couldn't be accepted. Please try another.";
      setErrors((prev) => ({ ...prev, password: message, form: undefined }));
      focusAfterSubmitRef.current = "password";
      toast.error("Please check your password", { description: message });
      return;
    }

    const isEmailError =
      code.includes("EMAIL") ||
      code === "INVALID_EMAIL" ||
      lowerMessage.includes("email");

    const message =
      rawMessage || "We couldn't create your account. Please try again.";

    setErrors((prev) =>
      isEmailError
        ? { ...prev, email: message, form: undefined }
        : { ...prev, form: message }
    );
    if (isEmailError) focusAfterSubmitRef.current = "email";

    toast.error("Couldn't create your account", { description: message });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    const nextErrors: FieldErrors = {};
    const nameError = validateName(name);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (nameError) nextErrors.name = nameError;
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;

    setErrors((prev) => ({ ...nextErrors, image: prev.image }));
    setTouched({ name: true, email: true, password: true });

    if (nameError || emailError || passwordError) {
      toast.error("Please fix the highlighted fields", {
        description: "A few details still need your attention.",
      });
      const firstInvalidField: TextField | undefined = (
        ["name", "email", "password"] as const
      ).find((field) => nextErrors[field]);
      if (firstInvalidField) {
        document.getElementById(firstInvalidField)?.focus();
      }
      return;
    }

    // Only "customer" and "vendor" can ever be submitted — never "admin".
    const safeRole: SignUpRole = role === "vendor" ? "vendor" : "customer";
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    setIsSubmitting(true);
    setSubmitStage(imageFile ? "image" : "account");

    let succeeded = false;
    try {
      let imageUrl: string | undefined;
      if (imageFile) {
        imageUrl = await uploadImageToImgBB(imageFile);
      }

      setSubmitStage("account");

      const payload: EmailSignUpInput = {
        name: trimmedName,
        email: normalizedEmail,
        password,
        role: safeRole,
        ...(imageUrl ? { image: imageUrl } : {}),
      };

      const result = await signUpWithEmail(payload);

      if (result.error || !result.data?.user) {
        applyAuthError(
          result.error ?? {
            code: "SIGN_UP_FAILED",
            message: "We couldn't create your account. Please try again.",
          }
        );
        return;
      }

      const createdUser = result.data.user;
      const confirmedRole: SignUpRole =
        createdUser.role === "vendor"
          ? "vendor"
          : createdUser.role === "customer"
            ? "customer"
            : safeRole;

      // Keep the navbar/profile in sync immediately; the session cookie is set.
      setUser({
        id: createdUser.id,
        name: createdUser.name ?? trimmedName,
        email: createdUser.email ?? normalizedEmail,
        image: createdUser.image ?? imageUrl ?? null,
        role: confirmedRole,
        businessName: createdUser.businessName ?? null,
        isBlocked: createdUser.isBlocked ?? false,
      });

      const destination = getDashboardHref(confirmedRole);
      succeeded = true;

      toast.success(
        confirmedRole === "vendor"
          ? "Vendor account created!"
          : "Welcome to PizzaHub!",
        {
          description:
            confirmedRole === "vendor"
              ? "Your kitchen is ready — let's get you to your vendor dashboard."
              : "Your account is ready. Let's find you something delicious.",
        }
      );

      router.push(destination);
      router.refresh();
    } catch (error) {
      if (error instanceof ImgBbError) {
        setImageError(error.message);
        toast.error("Couldn't upload your photo", {
          description: error.message,
        });
      } else {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "An unexpected error occurred. Please try again.";
        setErrors((prev) => ({ ...prev, form: message }));
        toast.error("Couldn't create your account", { description: message });
      }
    } finally {
      if (!succeeded) {
        setIsSubmitting(false);
        setSubmitStage("idle");
      }
    }
  };

  const handleGoogleSignUp = async () => {
    if (isSubmitting || isGoogleLoading) return;

    setErrors((prev) => ({ ...prev, form: undefined }));
    setIsGoogleLoading(true);

    try {
      // Google accounts start as customers (the backend's default role).
      const result = await signInWithGoogle(getDashboardHref("customer"));

      if (result?.error) {
        const message =
          result.error.message?.trim() ||
          "Google sign-up is unavailable right now. Please try again.";
        setErrors((prev) => ({ ...prev, form: message }));
        toast.error("Couldn't start Google sign-up", { description: message });
        setIsGoogleLoading(false);
      }
      // On success Better Auth redirects the browser to Google; keep the
      // button disabled until the redirect completes.
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Google sign-up is unavailable right now. Please try again.";
      setErrors((prev) => ({ ...prev, form: message }));
      toast.error("Couldn't start Google sign-up", { description: message });
      setIsGoogleLoading(false);
    }
  };

  const submitLabel =
    submitStage === "image"
      ? "Uploading photo…"
      : submitStage === "account"
        ? "Creating account…"
        : "Create account";

  return (
    <main className="relative isolate flex flex-1 items-center overflow-hidden px-4 py-10 sm:px-6 lg:py-16">
      {/* Warm ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 size-80 rounded-full bg-pizza-orange/15 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-stretch gap-8 lg:grid-cols-12">
        {/* Brand panel (desktop) */}
        <aside className="relative hidden overflow-hidden rounded-[2rem] bg-pizza-charcoal p-10 text-pizza-cream shadow-2xl shadow-pizza-charcoal/20 lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-pizza-red/45 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full bg-pizza-orange/35 blur-3xl"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-pizza-orange-light/25 bg-white/5 px-3.5 py-1.5 text-xs font-bold tracking-[0.16em] text-pizza-orange-light uppercase">
              <Sparkles className="size-3.5" aria-hidden />
              Join PizzaHub
            </span>

            <h2 className="mt-7 text-3xl leading-[1.1] font-extrabold tracking-tight text-balance xl:text-4xl">
              Your next favorite slice is{" "}
              <span className="text-pizza-orange-light">one account away.</span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-pizza-cream/70 sm:text-base">
              Order hot, fresh pizza from the best local kitchens — or bring
              your own recipes to the neighborhood.
            </p>

            <ul className="mt-9 space-y-5">
              {benefits.map(({ icon: Icon, title, description }) => (
                <li key={title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-white/8 text-pizza-orange-light ring-1 ring-white/10">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block font-heading text-sm font-bold text-pizza-cream">
                      {title}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed text-pizza-cream/65">
                      {description}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-10 flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pizza-red text-white shadow-md shadow-pizza-red/30">
              <Pizza className="size-5" aria-hidden />
            </span>
            <div>
              <p className="font-heading text-sm font-bold text-pizza-cream">
                25–30 min delivery
              </p>
              <p className="mt-0.5 text-xs text-pizza-cream/60">
                Piping hot, straight from the stone oven.
              </p>
            </div>
          </div>
        </aside>

        {/* Form card */}
        <Card className="gap-0 self-start rounded-3xl p-0 ring-1 ring-border/80 shadow-xl shadow-pizza-charcoal/[0.06] lg:col-span-7">
          <CardHeader className="gap-1.5 px-6 pt-7 sm:px-8 sm:pt-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-orange uppercase">
              <Pizza className="size-3.5" aria-hidden />
              Sign up
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Create your account
            </h1>
            <CardDescription className="text-sm leading-relaxed text-muted-foreground">
              Join PizzaHub in under a minute. Already have an account?{" "}
              <Link
                href={routes.signIn}
                className="rounded-sm font-semibold text-pizza-red underline-offset-4 transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                Sign in
              </Link>
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 pt-6 pb-7 sm:px-8 sm:pb-8">
            {/* Google OAuth */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => void handleGoogleSignUp()}
              disabled={isSubmitting || isGoogleLoading}
              className="h-12 w-full rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm hover:bg-secondary disabled:opacity-70"
            >
              {isGoogleLoading ? (
                <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
              ) : (
                <GoogleIcon className="size-4.5" />
              )}
              {isGoogleLoading
                ? "Redirecting to Google…"
                : "Sign up with Google"}
            </Button>

            <div className="my-6 flex items-center gap-3" aria-hidden>
              <span className="h-px flex-1 bg-border" />
              <span className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                or sign up with email
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              {errors.form ? (
                <div
                  id="signup-form-error"
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
                >
                  <CircleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden
                  />
                  <p>{errors.form}</p>
                </div>
              ) : null}

              {/* Full name */}
              <div>
                <Label
                  htmlFor="name"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Full Name <span className="text-pizza-red">*</span>
                </Label>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Maya Rossi"
                    value={name}
                    onChange={handleTextChange("name")}
                    onBlur={handleBlur("name")}
                    required
                    aria-required="true"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? "name-error" : undefined}
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border-input bg-background/70 pr-3.5 pl-10 text-base placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm"
                  />
                </div>
                <FieldError id="name-error" message={errors.name} />
              </div>

              {/* Email */}
              <div>
                <Label
                  htmlFor="email"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Email <span className="text-pizza-red">*</span>
                </Label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={handleTextChange("email")}
                    onBlur={handleBlur("email")}
                    required
                    aria-required="true"
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? "email-error" : undefined}
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border-input bg-background/70 pr-3.5 pl-10 text-base placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm"
                  />
                </div>
                <FieldError id="email-error" message={errors.email} />
              </div>

              {/* Password */}
              <div>
                <Label
                  htmlFor="password"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Password <span className="text-pizza-red">*</span>
                </Label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden
                  />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={password}
                    onChange={handleTextChange("password")}
                    onBlur={handleBlur("password")}
                    required
                    aria-required="true"
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={
                      errors.password
                        ? "password-requirements password-error"
                        : "password-requirements"
                    }
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border-input bg-background/70 pr-11 pl-10 text-base placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/50"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4.5" aria-hidden />
                    ) : (
                      <Eye className="size-4.5" aria-hidden />
                    )}
                  </button>
                </div>

                <ul
                  id="password-requirements"
                  aria-label="Password requirements"
                  className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs"
                >
                  {passwordRequirements.map(({ key, label }) => {
                    const met = passwordChecks[key];
                    return (
                      <li
                        key={key}
                        data-requirement={key}
                        data-met={met ? "true" : "false"}
                        className={cn(
                          "flex items-center gap-1.5 transition-colors",
                          met
                            ? "font-semibold text-pizza-basil"
                            : "text-muted-foreground"
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            "flex size-3.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                            met
                              ? "border-pizza-basil bg-pizza-basil text-white"
                              : "border-muted-foreground/40"
                          )}
                        >
                          {met ? (
                            <Check className="size-2.5" strokeWidth={3} />
                          ) : null}
                        </span>
                        <span>
                          <span className="sr-only">
                            {met ? "Met: " : "Not met: "}
                          </span>
                          {label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <FieldError id="password-error" message={errors.password} />
              </div>

              {/* Optional profile photo (ImgBB) */}
              <div>
                <Label
                  htmlFor="profile-image"
                  className="mb-1.5 text-sm font-semibold text-foreground"
                >
                  Profile Image{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </Label>

                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "rounded-2xl border border-dashed transition-all",
                    isDragging
                      ? "border-pizza-orange bg-pizza-orange/5 ring-3 ring-pizza-orange/15"
                      : "border-input bg-muted/30",
                    imageError && "border-destructive/60"
                  )}
                >
                  <input
                    ref={fileInputRef}
                    id="profile-image"
                    name="profile-image"
                    type="file"
                    accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
                    onChange={handleFileInputChange}
                    disabled={isSubmitting}
                    tabIndex={-1}
                    aria-hidden="true"
                    aria-describedby={
                      imageError
                        ? "profile-image-hint profile-image-error"
                        : "profile-image-hint"
                    }
                    className="sr-only"
                  />

                  {previewUrl ? (
                    <div className="flex items-center gap-3.5 p-3.5 sm:gap-4">
                      <Avatar className="size-16 shrink-0 ring-2 ring-pizza-orange/30">
                        <AvatarImage
                          src={previewUrl}
                          alt="Selected profile photo preview"
                          className="object-cover"
                        />
                        <AvatarFallback className="bg-pizza-red/10 text-pizza-red">
                          <ImagePlus className="size-6" aria-hidden />
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {imageFile?.name ?? "Profile photo"}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {imageFile ? `${formatFileSize(imageFile.size)} · ` : ""}
                          Uploaded when you create your account
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isSubmitting}
                            className="h-8 rounded-full border-border bg-card px-3 text-xs font-semibold"
                          >
                            <RefreshCw className="size-3.5" aria-hidden />
                            Change photo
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
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isSubmitting}
                      className="group flex w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl px-4 py-5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="flex size-10 items-center justify-center rounded-full bg-pizza-orange/10 text-pizza-orange transition-transform group-hover:-translate-y-0.5">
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
                        {Math.round(MAX_PROFILE_IMAGE_BYTES / (1024 * 1024))} MB
                      </span>
                    </button>
                  )}
                </div>

                <p
                  id="profile-image-hint"
                  className="mt-1.5 text-xs text-muted-foreground"
                >
                  Uploaded securely to ImgBB and shown on your PizzaHub profile.
                </p>
                <FieldError id="profile-image-error" message={imageError} />
              </div>

              {/* Account role */}
              <fieldset aria-describedby="role-hint">
                <legend className="text-sm font-semibold text-foreground">
                  Account Role <span className="text-pizza-red">*</span>
                </legend>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Choose how you&apos;ll use PizzaHub.
                </p>

                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  {roleOptions.map(
                    ({ value, title, hint, description, icon: Icon }) => {
                      const selected = role === value;
                      return (
                        <label
                          key={value}
                          data-role-option={value}
                          data-selected={selected ? "true" : "false"}
                          className={cn(
                            "relative flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-pizza-orange/35",
                            selected
                              ? "border-pizza-red bg-pizza-red/[0.06] shadow-sm ring-2 ring-pizza-red/15"
                              : "border-border bg-card hover:border-pizza-orange/50 hover:bg-muted/40"
                          )}
                        >
                          <input
                            type="radio"
                            name="role"
                            value={value}
                            checked={selected}
                            onChange={() => setRole(value)}
                            disabled={isSubmitting}
                            className="sr-only"
                          />
                          <span
                            aria-hidden
                            className={cn(
                              "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                              selected
                                ? "bg-pizza-red text-white shadow-sm shadow-pizza-red/25"
                                : "bg-pizza-orange/10 text-pizza-orange"
                            )}
                          >
                            <Icon className="size-4.5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className="font-heading text-sm font-bold text-foreground">
                                {title}
                              </span>
                              <span
                                aria-hidden
                                className={cn(
                                  "flex size-4.5 shrink-0 items-center justify-center rounded-full border transition-colors",
                                  selected
                                    ? "border-pizza-red bg-pizza-red text-white"
                                    : "border-muted-foreground/35 bg-card"
                                )}
                              >
                                {selected ? (
                                  <Check
                                    className="size-3"
                                    strokeWidth={3}
                                  />
                                ) : null}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[0.6875rem] font-bold tracking-[0.12em] text-pizza-orange uppercase">
                              {hint}
                            </span>
                            <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                              {description}
                            </span>
                          </span>
                        </label>
                      );
                    }
                  )}
                </div>

                <p
                  id="role-hint"
                  className="mt-2 text-xs leading-relaxed text-muted-foreground"
                >
                  Vendor accounts get a dedicated dashboard for menus and
                  orders. Signing up with Google creates a Customer account.
                </p>
              </fieldset>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting || isGoogleLoading}
                className="h-12 w-full rounded-full text-base font-bold shadow-lg shadow-pizza-red/25"
              >
                {isSubmitting ? (
                  <LoaderCircle
                    className="size-4.5 animate-spin"
                    aria-hidden
                  />
                ) : (
                  <UserPlus className="size-4.5" aria-hidden />
                )}
                {submitLabel}
              </Button>

              <p className="text-center text-xs leading-relaxed text-muted-foreground">
                By creating an account you agree to receive the occasional
                piping-hot pizza update from PizzaHub.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
