/**
 * PizzaHub API client.
 *
 * - Base URL comes from `NEXT_PUBLIC_API_URL` (defaults to http://localhost:3001).
 * - Every request sends cookies (`credentials: "include"`).
 * - Protected requests automatically attach a Better Auth JWT
 *   (`Authorization: Bearer <token>`) fetched from `GET /api/auth/token`.
 * - On a 401 the cached token is discarded, refreshed once, and the request is replayed.
 *
 * Usage:
 *   const items = await api.get<MenuItem[]>("/api/menu");
 *   const order = await api.post<{ order: Order }>("/api/orders", payload);
 */

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:3001"
).replace(/\/+$/, "");

const TOKEN_ENDPOINT = "/api/auth/token";
/** Refresh the JWT slightly before it actually expires. */
const TOKEN_EXPIRY_SKEW_MS = 30_000;
/** Used when the JWT has no readable `exp` claim. */
const FALLBACK_TOKEN_TTL_MS = 5 * 60_000;

export class ApiError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data: unknown;
  readonly url: string;

  constructor(response: Response, data: unknown, url: string) {
    super(
      extractErrorMessage(data) ??
        (response.statusText || `Request failed with status ${response.status}`)
    );
    this.name = "ApiError";
    this.status = response.status;
    this.statusText = response.statusText;
    this.data = data;
    this.url = url;
  }

  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }
}

function extractErrorMessage(data: unknown): string | null {
  if (typeof data === "string" && data.trim()) return data.trim();

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (typeof record.message === "string" && record.message.trim()) {
      return record.message;
    }
    if (typeof record.error === "string" && record.error.trim()) {
      return record.error;
    }
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/*                                  JWT cache                                 */
/* -------------------------------------------------------------------------- */

let cachedToken: string | null = null;
let cachedTokenExpiresAt = 0;
let pendingTokenRequest: Promise<string | null> | null = null;

function decodeJwtExpiry(token: string): number {
  try {
    const payload = token.split(".")[1];
    if (!payload) return 0;

    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "="
    );
    const claims = JSON.parse(atob(padded)) as { exp?: unknown };

    return typeof claims.exp === "number" ? claims.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

/** Forget the cached JWT (e.g. after signing out). */
export function clearAuthToken(): void {
  cachedToken = null;
  cachedTokenExpiresAt = 0;
}

/**
 * Returns a valid JWT from `GET /api/auth/token` (Better Auth `jwt` plugin).
 * Resolves to `null` for guests or when the token cannot be fetched.
 */
export async function getAuthToken(
  options: { forceRefresh?: boolean } = {}
): Promise<string | null> {
  const { forceRefresh = false } = options;

  if (
    !forceRefresh &&
    cachedToken &&
    Date.now() < cachedTokenExpiresAt - TOKEN_EXPIRY_SKEW_MS
  ) {
    return cachedToken;
  }

  if (pendingTokenRequest) return pendingTokenRequest;

  pendingTokenRequest = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}${TOKEN_ENDPOINT}`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        clearAuthToken();
        return null;
      }

      const data = (await response.json()) as { token?: unknown };
      if (typeof data.token !== "string" || !data.token) {
        clearAuthToken();
        return null;
      }

      cachedToken = data.token;
      cachedTokenExpiresAt =
        decodeJwtExpiry(data.token) || Date.now() + FALLBACK_TOKEN_TTL_MS;

      return cachedToken;
    } catch {
      clearAuthToken();
      return null;
    } finally {
      pendingTokenRequest = null;
    }
  })();

  return pendingTokenRequest;
}

/* -------------------------------------------------------------------------- */
/*                              Request utilities                             */
/* -------------------------------------------------------------------------- */

type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions
  extends Omit<RequestInit, "body" | "headers" | "credentials"> {
  /**
   * Request payload. Plain objects/arrays are JSON-encoded automatically;
   * strings, FormData, URLSearchParams, Blob, ArrayBuffer and ReadableStream
   * are passed through untouched.
   */
  body?: unknown;
  headers?: HeadersInit;
  /** Query-string parameters. `null` and `undefined` values are skipped. */
  query?: Record<string, QueryValue>;
  /**
   * Attach `Authorization: Bearer <jwt>` when available.
   * Auth endpoints (`/api/auth/*`) never receive the header.
   * @default true
   */
  auth?: boolean;
  /** Disable the refresh-token-and-retry behaviour on 401. @default false */
  skipAuthRefresh?: boolean;
  /**
   * Treat a 401 as a signed-out result and resolve to `null` instead of
   * throwing {@link ApiError}. Used by session probes such as
   * `GET /api/auth/me`, where 401 simply means "no active session".
   * @default false
   */
  silentUnauthorized?: boolean;
}

type ApiMethodOptions = Omit<ApiRequestOptions, "method" | "body">;

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const url = /^https?:\/\//i.test(path)
    ? new URL(path)
    : new URL(path.replace(/^\/+/, ""), `${API_BASE_URL}/`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === null || value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
}

function isRawBody(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    (typeof FormData !== "undefined" && body instanceof FormData) ||
    (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) ||
    (typeof Blob !== "undefined" && body instanceof Blob) ||
    (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) ||
    (typeof ReadableStream !== "undefined" && body instanceof ReadableStream)
  );
}

function serializeBody(body: unknown, headers: Headers): BodyInit | undefined {
  if (body === undefined || body === null) return undefined;
  if (isRawBody(body)) return body;

  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return JSON.stringify(body);
}

async function readResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204 || response.status === 205) return null;

  const text = await response.text();
  if (!text) return null;

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("json")) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }

  return text;
}

/**
 * Perform a typed API request and return the parsed response body.
 * Throws {@link ApiError} for non-2xx responses.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    headers: inputHeaders,
    query,
    auth = true,
    skipAuthRefresh = false,
    silentUnauthorized = false,
    cache = "no-store",
    ...rest
  } = options;

  const url = buildUrl(path, query);
  const pathname = new URL(url).pathname;
  const isAuthEndpoint = pathname.startsWith("/api/auth/");
  const isSessionProbe = pathname === "/api/auth/me";
  // Public menu reads never require a session; a stale cached JWT must not
  // turn a guest's menu request into a 401.
  const isPublicMenuRead =
    method.toUpperCase() === "GET" &&
    (pathname === "/api/menu" || pathname.startsWith("/api/menu/"));
  const attachAuth = auth && !isAuthEndpoint && !isPublicMenuRead;
  const treatUnauthorizedAsSignedOut = silentUnauthorized || isSessionProbe;

  const execute = async (token: string | null): Promise<Response> => {
    const headers = new Headers(inputHeaders);
    if (!headers.has("Accept")) headers.set("Accept", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);

    return fetch(url, {
      ...rest,
      method,
      headers,
      body: serializeBody(body, headers),
      credentials: "include",
      cache,
    });
  };

  const token = attachAuth ? await getAuthToken() : null;
  let response = await execute(token);

  // The JWT may have expired or been revoked: refresh once and replay.
  if (response.status === 401) {
    if (attachAuth && !skipAuthRefresh) {
      clearAuthToken();
      const refreshedToken = await getAuthToken({ forceRefresh: true });
      if (refreshedToken) {
        response = await execute(refreshedToken);
      }
    }
    if (response.status === 401) {
      clearAuthToken();
    }
  }

  const data = await readResponseBody(response);
  if (!response.ok) {
    // A 401 from the session probe (or an explicitly silent request) just
    // means the visitor is signed out; never surface it as an error.
    if (response.status === 401 && treatUnauthorizedAsSignedOut) {
      return null as T;
    }
    throw new ApiError(response, data, url);
  }

  return data as T;
}

export const api = {
  request: apiFetch,

  get<T = unknown>(path: string, options: ApiMethodOptions = {}) {
    return apiFetch<T>(path, { ...options, method: "GET" });
  },

  delete<T = unknown>(path: string, options: ApiMethodOptions = {}) {
    return apiFetch<T>(path, { ...options, method: "DELETE" });
  },

  post<T = unknown>(
    path: string,
    body?: unknown,
    options: ApiMethodOptions = {}
  ) {
    return apiFetch<T>(path, { ...options, method: "POST", body });
  },

  put<T = unknown>(
    path: string,
    body?: unknown,
    options: ApiMethodOptions = {}
  ) {
    return apiFetch<T>(path, { ...options, method: "PUT", body });
  },

  patch<T = unknown>(
    path: string,
    body?: unknown,
    options: ApiMethodOptions = {}
  ) {
    return apiFetch<T>(path, { ...options, method: "PATCH", body });
  },
};
