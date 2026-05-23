import { api } from "@/lib/apiClient";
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
  locationId?: string;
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
  return api.get(`${adminCampaignApiPath("/registrations")}?${params}`, true);
}
