/**
 * Base URL of the PizzaHub Express/Better Auth backend.
 * Override with NEXT_PUBLIC_API_URL in .env.local when deploying.
 */
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"
).replace(/\/+$/, "");
