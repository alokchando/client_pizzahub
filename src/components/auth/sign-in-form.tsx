"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  Clock,
  Eye,
  EyeOff,
  LayoutDashboard,
  LoaderCircle,
  Lock,
  LogIn,
  Mail,
  Pizza,
  ShieldCheck,
  Sparkles,
  Star,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { FieldError } from "@/components/auth/field-error";
import { GoogleIcon } from "@/components/icons/google-icon";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { signInWithEmail, signInWithGoogle } from "@/lib/auth-client";
import { getDashboardHref, roleLabels, routes } from "@/lib/navigation";
import { getDisplayName, normalizeUserRole } from "@/types/auth";

/* -------------------------------------------------------------------------- */
/*                            Validation helpers                              */
/* -------------------------------------------------------------------------- */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Session marker used to confirm a Google OAuth round-trip back to /sign-in. */
const OAUTH_PENDING_KEY = "pizzahub:oauth-provider";

type TextField = "email" | "password";

interface FieldErrors {
  email?: string;
  password?: string;
  form?: string;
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
  // Matches the backend's emailAndPassword.minPasswordLength.
  if (value.length < 6) return "Password must be at least 6 characters.";
  return undefined;
}

function hasPendingGoogleSignIn(): boolean {
  try {
    return window.sessionStorage.getItem(OAUTH_PENDING_KEY) === "google";
  } catch {
    return false;
  }
}

function rememberGoogleSignIn(): void {
  try {
    window.sessionStorage.setItem(OAUTH_PENDING_KEY, "google");
  } catch {
    // Storage can be blocked in privacy modes; the redirect still works.
  }
}

function clearPendingGoogleSignIn(): void {
  try {
    window.sessionStorage.removeItem(OAUTH_PENDING_KEY);
  } catch {
    // Ignore unavailable storage.
  }
}

/* -------------------------------------------------------------------------- */
/*                              Static content                                */
/* -------------------------------------------------------------------------- */

const highlights: {
  icon: LucideIcon;
  title: string;
  description: string;
}[] = [
  {
    icon: Clock,
    title: "Pick up where you left off",
    description:
      "Saved favorites, delivery addresses and live order tracking are right where you left them.",
  },
  {
    icon: LayoutDashboard,
    title: "The right dashboard, automatically",
    description:
      "Customers, vendors and admins each land on the workspace built for their role.",
  },
  {
    icon: ShieldCheck,
    title: "Secure sign-in",
    description:
      "Use your password or Google — protected by Better Auth sessions.",
  },
];

/* -------------------------------------------------------------------------- */
/*                                Sign-in form                                */
/* -------------------------------------------------------------------------- */

export function SignInForm() {
  const router = useRouter();
  const { user, isLoading: isAuthLoading, setUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Record<TextField, boolean>>({
    email: false,
    password: false,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  // Server errors arrive while the inputs are disabled; focus once they re-enable.
  const focusAfterSubmitRef = useRef<TextField | null>(null);
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (isSubmitting) return;
    const targetId = focusAfterSubmitRef.current;
    if (!targetId) return;
    focusAfterSubmitRef.current = null;
    document.getElementById(targetId)?.focus();
  }, [isSubmitting]);

  // Role-aware redirect for sessions that already exist: returning from Google
  // OAuth, or opening /sign-in while signed in. Email sign-in redirects itself
  // once the response tells us the account's role.
  useEffect(() => {
    if (isAuthLoading) return;

    if (!user) {
      // A guest with an unfinished Google marker cancelled or hit an error.
      if (!isSubmitting && !isGoogleLoading && hasPendingGoogleSignIn()) {
        clearPendingGoogleSignIn();
        toast.error("Google sign-in wasn't completed", {
          description:
            "No account was signed in. Please try again or use your email and password.",
        });
      }
      return;
    }

    if (isSubmitting || isGoogleLoading || redirectingRef.current) return;
    redirectingRef.current = true;

    const role = normalizeUserRole(user.role);
    if (hasPendingGoogleSignIn()) {
      clearPendingGoogleSignIn();
      toast.success("Signed in with Google!", {
        description: `Welcome back! Opening your ${roleLabels[role]} dashboard.`,
      });
    }

    router.replace(getDashboardHref(role));
    router.refresh();
  }, [isAuthLoading, user, isSubmitting, isGoogleLoading, router]);

  const validateField = (field: TextField, value: string) =>
    field === "email" ? validateEmail(value) : validatePassword(value);

  const handleTextChange =
    (field: TextField) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      if (field === "email") setEmail(value);
      else setPassword(value);

      // Clear a server error as soon as the visitor edits a field.
      if (errors.form) {
        setErrors((prev) => ({ ...prev, form: undefined }));
      }

      // Live-validate once the field has been blurred (or an error is showing).
      if (touched[field] || errors[field]) {
        setErrors((prev) => ({
          ...prev,
          [field]: validateField(field, value),
        }));
      }
    };

  const handleBlur = (field: TextField) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const value = field === "email" ? email : password;
    setErrors((prev) => ({
      ...prev,
      [field]: validateField(field, value),
    }));
  };

  const applySignInError = (error: {
    code?: string;
    message?: string;
    status?: number;
  }) => {
    const code = (error.code ?? "").toUpperCase();
    const rawMessage = error.message?.trim() ?? "";
    const lowerMessage = rawMessage.toLowerCase();

    let message: string;
    let toastTitle: string;
    let focusField: TextField | null = null;

    if (
      code === "INVALID_EMAIL_OR_PASSWORD" ||
      code === "INVALID_CREDENTIALS" ||
      lowerMessage.includes("invalid email or password") ||
      lowerMessage.includes("invalid credentials") ||
      lowerMessage.includes("incorrect password")
    ) {
      message = "Incorrect email or password. Please double-check and try again.";
      toastTitle = "Incorrect email or password";
      focusField = "password";
    } else if (
      code === "EMAIL_NOT_VERIFIED" ||
      lowerMessage.includes("verify your email")
    ) {
      message =
        rawMessage || "Please verify your email address before signing in.";
      toastTitle = "Email not verified";
      focusField = "email";
    } else if (
      code === "TOO_MANY_REQUESTS" ||
      error.status === 429 ||
      lowerMessage.includes("too many")
    ) {
      message =
        rawMessage ||
        "Too many sign-in attempts. Please wait a moment and try again.";
      toastTitle = "Too many attempts";
      focusField = "password";
    } else {
      message = rawMessage || "We couldn't sign you in. Please try again.";
      toastTitle = "Couldn't sign you in";
    }

    setErrors({ form: message });
    if (focusField) focusAfterSubmitRef.current = focusField;
    toast.error(toastTitle, { description: message });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    const nextErrors: FieldErrors = {};
    if (emailError) nextErrors.email = emailError;
    if (passwordError) nextErrors.password = passwordError;

    setErrors(nextErrors);
    setTouched({ email: true, password: true });

    if (emailError || passwordError) {
      toast.error("Please fix the highlighted fields", {
        description: "Check your email and password, then try again.",
      });
      document.getElementById(emailError ? "email" : "password")?.focus();
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    setIsSubmitting(true);

    let succeeded = false;
    try {
      const result = await signInWithEmail({
        email: normalizedEmail,
        password,
      });

      if (result.error || !result.data?.user) {
        applySignInError(
          result.error ?? {
            code: "SIGN_IN_FAILED",
            message: "We couldn't sign you in. Please try again.",
          }
        );
        return;
      }

      const signedInUser = result.data.user;
      const role = normalizeUserRole(signedInUser.role);
      const destination = getDashboardHref(role);
      const fullName = signedInUser.name?.trim() ?? "";
      const firstName = fullName ? fullName.split(/\s+/)[0] : "";

      // Drop any abandoned Google marker before the email sign-in lands.
      clearPendingGoogleSignIn();

      // Keep the navbar/profile in sync immediately; the session cookie is set.
      setUser({
        id: signedInUser.id,
        name: signedInUser.name ?? "",
        email: signedInUser.email ?? normalizedEmail,
        image: signedInUser.image ?? null,
        role,
        businessName: signedInUser.businessName ?? null,
        isBlocked: signedInUser.isBlocked ?? false,
      });

      succeeded = true;
      toast.success(
        firstName ? `Welcome back, ${firstName}!` : "Welcome back!",
        {
          description: `Signed in as ${roleLabels[role]}. Taking you to your dashboard.`,
        }
      );

      router.replace(destination);
      router.refresh();
    } catch {
      const message =
        "We couldn't reach PizzaHub. Check your connection and try again.";
      setErrors({ form: message });
      toast.error("Couldn't sign you in", { description: message });
    } finally {
      if (!succeeded) setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleLoading) return;

    setErrors((prev) => ({ ...prev, form: undefined }));
    setIsGoogleLoading(true);
    rememberGoogleSignIn();

    try {
      // Role isn't known until Google returns, so come back to /sign-in where
      // the redirect effect sends the user to their role's dashboard.
      const result = await signInWithGoogle(routes.signIn);

      if (result?.error) {
        clearPendingGoogleSignIn();
        const message =
          result.error.message?.trim() ||
          "Google sign-in is unavailable right now. Please try again.";
        setErrors((prev) => ({ ...prev, form: message }));
        toast.error("Couldn't start Google sign-in", {
          description: message,
        });
        setIsGoogleLoading(false);
      }
      // On success Better Auth redirects the browser to Google; keep the
      // button disabled until the redirect completes.
    } catch (error) {
      clearPendingGoogleSignIn();
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Google sign-in is unavailable right now. Please try again.";
      setErrors((prev) => ({ ...prev, form: message }));
      toast.error("Couldn't start Google sign-in", { description: message });
      setIsGoogleLoading(false);
    }
  };

  const isBusy = isSubmitting || isGoogleLoading;
  const redirectRole = user ? normalizeUserRole(user.role) : null;
  const showRedirectState =
    Boolean(redirectRole) && !isSubmitting && !isGoogleLoading;

  if (showRedirectState && user && redirectRole) {
    const displayName = getDisplayName(user);
    return (
      <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden px-4 py-16 sm:px-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-32 -left-24 size-80 rounded-full bg-pizza-orange/15 blur-3xl" />
          <div className="absolute -right-24 -bottom-32 size-96 rounded-full bg-pizza-red/10 blur-3xl" />
        </div>

        <Card className="relative w-full max-w-md items-center gap-0 rounded-3xl px-6 py-10 text-center ring-1 ring-border/80 shadow-xl shadow-pizza-charcoal/[0.06]">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-pizza-red text-white shadow-lg shadow-pizza-red/25">
            <Pizza className="size-7" aria-hidden />
          </span>
          <LoadingSpinner
            className="mt-5"
            size="md"
            label="Taking you to your dashboard…"
          />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground">
            You&apos;re already signed in
          </h1>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
            Welcome back, {displayName}. Taking you to your{" "}
            <span className="font-semibold text-foreground">
              {roleLabels[redirectRole]} dashboard
            </span>
            …
          </p>
        </Card>
      </main>
    );
  }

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
              PizzaHub
            </span>

            <h2 className="mt-7 text-3xl leading-[1.1] font-extrabold tracking-tight text-balance xl:text-4xl">
              Good to see you again. Your next slice is{" "}
              <span className="text-pizza-orange-light">
                already in the oven.
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-pizza-cream/70 sm:text-base">
              Sign in to reorder favorites in a tap, track a live delivery, or
              run your kitchen from your dashboard.
            </p>

            <ul className="mt-9 space-y-5">
              {highlights.map(({ icon: Icon, title, description }) => (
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

          <figure className="relative mt-10 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
            <div
              className="flex items-center gap-1 text-pizza-orange-light"
              aria-hidden
            >
              {Array.from({ length: 5 }).map((_, index) => (
                <Star key={index} className="size-3.5 fill-current" />
              ))}
            </div>
            <blockquote className="mt-2 text-sm leading-relaxed text-pizza-cream/80">
              &ldquo;Ordered, tracked and on my table before the game started.
              PizzaHub just gets dinner done.&rdquo;
            </blockquote>
            <figcaption className="mt-2.5 text-xs font-semibold text-pizza-cream/60">
              Maya R. · PizzaHub customer
            </figcaption>
          </figure>
        </aside>

        {/* Form card */}
        <Card className="gap-0 self-start rounded-3xl p-0 ring-1 ring-border/80 shadow-xl shadow-pizza-charcoal/[0.06] lg:col-span-7">
          <CardHeader className="gap-1.5 px-6 pt-7 sm:px-8 sm:pt-8">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-pizza-orange/10 px-3 py-1 text-[0.6875rem] font-bold tracking-[0.16em] text-pizza-orange uppercase">
              <LogIn className="size-3.5" aria-hidden />
              Sign in
            </span>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Welcome back
            </h1>
            <CardDescription className="text-sm leading-relaxed text-muted-foreground">
              Sign in to your PizzaHub account. New to PizzaHub?{" "}
              <Link
                href={routes.signUp}
                className="rounded-sm font-semibold text-pizza-red underline-offset-4 transition-colors hover:text-pizza-red-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange focus-visible:ring-offset-2 focus-visible:ring-offset-card"
              >
                Create an account
              </Link>
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 pt-6 pb-7 sm:px-8 sm:pb-8">
            {/* Google OAuth */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => void handleGoogleSignIn()}
              disabled={isBusy}
              className="h-12 w-full rounded-full border-border bg-card px-5 text-sm font-semibold text-foreground shadow-sm hover:bg-secondary disabled:opacity-70"
            >
              {isGoogleLoading ? (
                <LoaderCircle className="size-4.5 animate-spin" aria-hidden />
              ) : (
                <GoogleIcon className="size-4.5" />
              )}
              {isGoogleLoading
                ? "Redirecting to Google…"
                : "Sign in with Google"}
            </Button>

            <div className="my-6 flex items-center gap-3" aria-hidden>
              <span className="h-px flex-1 bg-border" />
              <span className="text-[0.6875rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                or sign in with email
              </span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isBusy || undefined}
              className="space-y-5"
            >
              {errors.form ? (
                <div
                  id="signin-form-error"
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
                    disabled={isBusy}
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
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={handleTextChange("password")}
                    onBlur={handleBlur("password")}
                    required
                    aria-required="true"
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    disabled={isBusy}
                    className="h-11 rounded-xl border-input bg-background/70 pr-11 pl-10 text-base placeholder:text-muted-foreground/60 focus-visible:border-pizza-orange focus-visible:ring-pizza-orange/25 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    disabled={isBusy}
                    className="absolute top-1/2 right-2.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pizza-orange/50 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4.5" aria-hidden />
                    ) : (
                      <Eye className="size-4.5" aria-hidden />
                    )}
                  </button>
                </div>
                <FieldError id="password-error" message={errors.password} />
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isBusy}
                className="h-12 w-full rounded-full text-base font-bold shadow-lg shadow-pizza-red/25"
              >
                {isSubmitting ? (
                  <LoaderCircle
                    className="size-4.5 animate-spin"
                    aria-hidden
                  />
                ) : (
                  <LogIn className="size-4.5" aria-hidden />
                )}
                {isSubmitting ? "Signing in…" : "Sign in"}
              </Button>

              <p className="text-center text-xs leading-relaxed text-muted-foreground">
                We&apos;ll take you straight to the dashboard for your account
                role — Customer, Vendor or Admin.
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
