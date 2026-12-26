import { LoaderCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const spinnerSizes = {
  xs: { icon: "size-4", stroke: 2, label: "text-xs" },
  sm: { icon: "size-5", stroke: 2, label: "text-sm" },
  md: { icon: "size-8", stroke: 2, label: "text-sm" },
  lg: { icon: "size-12", stroke: 1.75, label: "text-base" },
  xl: { icon: "size-16", stroke: 1.5, label: "text-base" },
} as const;

type SpinnerSize = keyof typeof spinnerSizes;

interface LoadingSpinnerProps {
  /** Visual size of the spinner. @default "md" */
  size?: SpinnerSize;
  /** Accessible label and optional visible caption. @default "Loading…" */
  label?: string;
  /** Show the label next to the spinner instead of only for screen readers. */
  showLabel?: boolean;
  /** Fill the viewport area with a centered spinner (route/page loading). */
  fullPage?: boolean;
  className?: string;
}

/**
 * Reusable loading spinner.
 *
 * @example
 * <LoadingSpinner />
 * <LoadingSpinner size="sm" showLabel label="Saving…" />
 * <LoadingSpinner fullPage label="Loading your menu…" />
 */
export function LoadingSpinner({
  size = "md",
  label = "Loading…",
  showLabel = false,
  fullPage = false,
  className,
}: LoadingSpinnerProps) {
  const { icon, stroke, label: labelSize } = spinnerSizes[size];

  const spinner = (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className={cn(
        "flex items-center justify-center gap-3 text-muted-foreground",
        fullPage && "min-h-[50vh] w-full flex-1 px-6 py-16",
        className
      )}
    >
      <LoaderCircle
        className={cn("shrink-0 animate-spin text-pizza-red", icon)}
        strokeWidth={stroke}
        aria-hidden
      />
      {showLabel ? (
        <span className={cn("font-medium text-foreground", labelSize)}>
          {label}
        </span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </div>
  );

  return fullPage ? (
    <div className="flex w-full flex-1 items-center justify-center">{spinner}</div>
  ) : (
    spinner
  );
}

export default LoadingSpinner;
