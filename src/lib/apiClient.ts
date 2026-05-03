/**
 * apiClient.ts
 * Centralized HTTP client for all Steam API calls.
 * Automatically attaches Firebase Auth tokens to admin requests.
 */

import { auth } from "@/lib/firebase";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  auth?: boolean; // attach Firebase ID token if true
};

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string | undefined,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth: requiresAuth = false } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Attach Firebase ID token for admin routes
  if (requiresAuth) {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new ApiError(401, "NO_USER", "Not authenticated.");
    const token = await currentUser.getIdToken();
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method,
    headers,
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

  const json = await res.json().catch(() => ({ success: false, message: "Invalid server response." }));

  if (!res.ok) {
    throw new ApiError(res.status, json.code, json.message || "Request failed.");
  }

  return json as T;
}

// ── Convenience wrappers ─────────────────────────────────────────────

export const api = {
  get: <T>(endpoint: string, requiresAuth = false) =>
    request<T>(endpoint, { method: "GET", auth: requiresAuth }),

  post: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "POST", body, auth: requiresAuth }),

  put: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "PUT", body, auth: requiresAuth }),

  patch: <T>(endpoint: string, body: unknown, requiresAuth = false) =>
    request<T>(endpoint, { method: "PATCH", body, auth: requiresAuth }),

  delete: <T>(endpoint: string, requiresAuth = false) =>
    request<T>(endpoint, { method: "DELETE", auth: requiresAuth }),
};

export { ApiError };
