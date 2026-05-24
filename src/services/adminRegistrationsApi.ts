import { api, normalizePaginated } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

export interface AdminRegistrationRow {
  id: string;
  fullName: string;
  normalizedName: string;
  ip: string;
  userAgent: string;
  registeredAt?: string;
  status: "completed" | "incomplete";
  geoStatus?: string;
  locationId?: string | null;
  ipGeoStatus?: string | null;
}

export async function deleteRegistration(id: string): Promise<void> {
  await api.delete(adminCampaignApiPath(`/registrations/${encodeURIComponent(id)}`), true);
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
  const res = await api.get<Record<string, unknown>>(
    `${adminCampaignApiPath("/registrations")}?${params}`,
    true
  );
  return normalizePaginated<AdminRegistrationRow[]>(res);
}
