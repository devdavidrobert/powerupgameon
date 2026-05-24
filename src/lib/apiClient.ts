/**
 * apiClient.ts
 * Centralized HTTP client for all Steam API calls.
 * Attaches Firebase ID tokens for admin requests and CSRF tokens for mutations.
 */

import { auth } from "@/lib/firebase";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean;
  /** When set, body is sent as-is (e.g. FormData) and Content-Type is omitted. */
  rawBody?: BodyInit;
};

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string | undefined,
    message: string,
    public data?: Record<string, unknown>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function normalizePaginated<T>(json: Record<string, unknown>): {
  success: boolean;
  data: T;
  nextCursor: string | null;
  hasMore: boolean;
} {
  return {
    success: Boolean(json.success),
    data: json.data as T,
    nextCursor: (json.nextCursor ?? json.next_cursor ?? null) as string | null,
    hasMore: Boolean(json.hasMore ?? json.has_more),
  };
}

let csrfToken: string | null = null;

async function fetchCsrfToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/csrf-token`, {
    method: "GET",
    credentials: "include",
  });
  const json = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    data?: { csrfToken?: string };
  };
  const token = json.data?.csrfToken;
  if (!token) throw new ApiError(res.status, "CSRF", "Could not obtain CSRF token.");
  csrfToken = token;
  return token;
}

async function getCsrfHeader(): Promise<Record<string, string>> {
  const token = csrfToken || (await fetchCsrfToken());
  return { "X-CSRF-Token": token };
}

async function request<T>(endpoint: string, options: RequestOptions = {}, allowCsrfRetry = true): Promise<T> {
  const { method = "GET", body, auth: requiresAuth = false, rawBody } = options;

  const headers: Record<string, string> = {};

  if (!rawBody) {
    headers["Content-Type"] = "application/json";
  }

  if (requiresAuth) {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new ApiError(401, "NO_USER", "Not authenticated.");
    const token = await currentUser.getIdToken();
    headers["Authorization"] = `Bearer ${token}`;
  }

  const mutating = method !== "GET";
  if (mutating) {
    const csrf = await getCsrfHeader();
    Object.assign(headers, csrf);
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    credentials: "include",
    ...(rawBody !== undefined
      ? { body: rawBody }
      : body !== undefined
        ? { body: JSON.stringify(body) }
        : {}),
  });

  const json = (await res.json().catch(() => ({
    success: false,
    message: "Invalid server response.",
  }))) as {
    success?: boolean;
    message?: string;
    code?: string;
    data?: Record<string, unknown>;
  };

  if (!res.ok) {
    if (
      allowCsrfRetry &&
      res.status === 403 &&
      json.code === "CSRF_INVALID" &&
      mutating
    ) {
      csrfToken = null;
      return request<T>(endpoint, options, false);
    }
    if (res.status === 429) {
      throw new ApiError(
        res.status,
        json.code || "RATE_LIMITED",
        json.message || "Too many attempts. Please wait and try again.",
        json.data
      );
    }
    throw new ApiError(res.status, json.code, json.message || "Request failed.", json.data);
  }

  return json as T;
}

export const api = {
  get: <T>(endpoint: string, requiresAuth = false) =>
    request<T>(endpoint, { method: "GET", auth: requiresAuth }),

  post: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "POST", body, auth: requiresAuth }),

  put: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "PUT", body, auth: requiresAuth }),

  patch: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "PATCH", body, auth: requiresAuth }),

  delete: <T>(endpoint: string, authOrBody?: boolean | unknown, auth = false) => {
    if (typeof authOrBody === "boolean") {
      return request<T>(endpoint, { method: "DELETE", auth: authOrBody });
    }
    return request<T>(endpoint, {
      method: "DELETE",
      body: authOrBody,
      auth,
    });
  },

  upload: <T>(endpoint: string, formData: FormData, requiresAuth = false) =>
    request<T>(endpoint, { method: "POST", rawBody: formData, auth: requiresAuth }),
};

export { ApiError };
