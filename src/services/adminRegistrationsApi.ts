import { api } from "@/lib/apiClient";

export interface AdminRegistrationRow {
  id: string;
  fullName: string;
  normalizedName: string;
  ip: string;
  userAgent: string;
  registeredAt?: string;
  status: "completed" | "incomplete";
}

export async function fetchRegistrationsAdminPage(
  limit: number,
  cursor?: string | null
): Promise<{
  success: boolean;
  data: AdminRegistrationRow[];
  nextCursor: string | null;
  hasMore: boolean;
}> {
  const params = new URLSearchParams({ limit: String(limit) });
  if (cursor) params.set("cursor", cursor);
  return api.get(`/registrations?${params}`, true);
}
