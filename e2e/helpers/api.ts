import { API_ORIGIN, API_URL, ADMIN_TOKEN, CAMPAIGN_SLUG, campaignPath, campaignPathFor } from "./env";

export interface AdminQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
  order: number;
}

export interface ApiHealth {
  ok: boolean;
  apiReachable: boolean;
  frontendReachable: boolean;
  message?: string;
}

let cachedCsrf: string | null = null;

export async function fetchCsrfToken(): Promise<string> {
  if (cachedCsrf) return cachedCsrf;

  const res = await fetch(`${API_URL}/csrf-token`, { credentials: "include" });
  if (!res.ok) {
    throw new Error(`CSRF fetch failed: ${res.status}`);
  }

  const json = (await res.json()) as { data?: { csrfToken?: string } };
  const token = json.data?.csrfToken;
  if (!token) {
    throw new Error("CSRF response missing token");
  }

  cachedCsrf = token;
  return token;
}

function authHeaders(csrf: string, admin = false): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrf,
  };
  if (admin && ADMIN_TOKEN) {
    headers.Authorization = `Bearer ${ADMIN_TOKEN}`;
  }
  return headers;
}

export async function fetchPublicQuestions(): Promise<Array<{ id: string; text: string; options: string[] }>> {
  const csrf = await fetchCsrfToken();
  const res = await fetch(campaignPath("/questions"), {
    headers: authHeaders(csrf),
  });
  if (!res.ok) {
    throw new Error(`Questions fetch failed: ${res.status}`);
  }
  const json = (await res.json()) as { data?: Array<{ id: string; text: string; options: string[] }> };
  return json.data ?? [];
}

/** Admin endpoint returns correctIndex — used to drive UI with 100% score. */
export async function fetchAdminQuestions(): Promise<AdminQuestion[]> {
  if (!ADMIN_TOKEN) {
    return [];
  }

  const csrf = await fetchCsrfToken();
  const res = await fetch(campaignPath("/questions/admin/full"), {
    headers: authHeaders(csrf, true),
  });
  if (!res.ok) {
    return [];
  }
  const json = (await res.json()) as { data?: AdminQuestion[] };
  return json.data ?? [];
}

export async function resolveCorrectAnswers(): Promise<number[]> {
  const adminQuestions = await fetchAdminQuestions();
  if (adminQuestions.length > 0) {
    return adminQuestions.sort((a, b) => a.order - b.order).map((q) => q.correctIndex);
  }

  const publicQuestions = await fetchPublicQuestions();
  return publicQuestions.map(() => 0);
}

export async function resolveCampaignSlug(preferred = CAMPAIGN_SLUG): Promise<string> {
  const probe = await fetch(campaignPathFor(preferred, "/questions"));
  if (probe.ok) {
    return preferred;
  }

  if (!ADMIN_TOKEN) {
    throw new Error(
      `Campaign "${preferred}" not found (${probe.status}). Set CAMPAIGN_SLUG or ADMIN_TOKEN to auto-discover.`
    );
  }

  const res = await fetch(`${API_URL}/campaigns`, {
    headers: { Authorization: `Bearer ${ADMIN_TOKEN}` },
  });
  if (!res.ok) {
    throw new Error(`Could not list campaigns: ${res.status}`);
  }

  const json = (await res.json()) as {
    data?: Array<{ slug: string; status?: string }>;
  };
  const campaigns = json.data ?? [];
  const active = campaigns.find((c) => c.status === "active") ?? campaigns[0];
  if (!active?.slug) {
    throw new Error("No campaigns available for E2E tests.");
  }

  const verify = await fetch(campaignPathFor(active.slug, "/questions"));
  if (!verify.ok) {
    throw new Error(`Campaign "${active.slug}" has no questions (${verify.status}).`);
  }

  return active.slug;
}

export async function checkStackHealth(baseUrl: string): Promise<ApiHealth> {
  let apiReachable = false;
  let frontendReachable = false;

  try {
    const healthRes = await fetch(`${API_ORIGIN}/health`, { signal: AbortSignal.timeout(5000) });
    apiReachable = healthRes.ok;
  } catch {
    apiReachable = false;
  }

  try {
    const frontRes = await fetch(baseUrl, { signal: AbortSignal.timeout(5000) });
    frontendReachable = frontRes.ok;
  } catch {
    frontendReachable = false;
  }

  const ok = apiReachable && frontendReachable;
  return {
    ok,
    apiReachable,
    frontendReachable,
    message: ok
      ? undefined
      : `Stack not ready (api=${apiReachable}, frontend=${frontendReachable}). Start API on :4000 and Next.js on :3000.`,
  };
}
