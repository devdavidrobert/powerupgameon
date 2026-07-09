import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_BYTES = 5 * 1024 * 1024;

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

/** Returns the `asset://` ref to persist on the campaign document. */
export async function uploadBrandLogo(_campaignSlug: string, file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Logo must be PNG, JPEG, WebP, or SVG.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Logo must be 5 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const res = await api.upload<ApiResponse<{ url: string; assetRef?: string }>>(
    adminCampaignApiPath("/settings/brand-logos/upload"),
    formData,
    true
  );

  const assetRef = res.data?.assetRef?.trim() || res.data?.url?.trim();
  if (!assetRef) {
    throw new Error("Upload succeeded but no logo URL was returned.");
  }

  return assetRef;
}
