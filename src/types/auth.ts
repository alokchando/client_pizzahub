export type UserRole = "customer" | "vendor" | "admin";

/** Roles a visitor may self-register as. Admin accounts are never self-assigned. */
export type SignUpRole = Exclude<UserRole, "admin">;

/**
 * Shape of the user returned by the backend (`GET /api/auth/me`).
 * `role` is kept loose because it comes from the API and is normalized with
 * `normalizeUserRole` before use.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
  businessName?: string | null;
  isBlocked?: boolean;
  /** Vendor subscription tier (`"free"` or `"premium"`). */
  subscriptionPlan?: string | null;
  subscriptionExpiresAt?: string | null;
}

const USER_ROLES: readonly UserRole[] = ["customer", "vendor", "admin"];

export function normalizeUserRole(role?: string | null): UserRole {
  const value = typeof role === "string" ? role.trim().toLowerCase() : "";
  return (USER_ROLES as readonly string[]).includes(value)
    ? (value as UserRole)
    : "customer";
}

export function getDisplayName(user: Pick<AuthUser, "name" | "email">): string {
  const name = user.name?.trim();
  if (name) return name;
  const emailName = user.email?.split("@")[0]?.trim();
  return emailName || "Pizza Lover";
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PH";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
