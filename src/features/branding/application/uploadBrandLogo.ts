import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_BYTES = 2 * 1024 * 1024;

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export async function uploadBrandLogo(_campaignSlug: string, file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Logo must be PNG, JPEG, WebP, or SVG.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Logo must be 2 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const res = await api.upload<ApiResponse<{ url: string }>>(
    adminCampaignApiPath("/settings/brand-logos/upload"),
    formData,
    true
  );

  if (!res.data?.url) {
    throw new Error("Upload succeeded but no logo URL was returned.");
  }

  return res.data.url;
}
