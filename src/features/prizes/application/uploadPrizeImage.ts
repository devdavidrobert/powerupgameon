import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";
import type { Prize } from "@/types/prize";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_BYTES = 5 * 1024 * 1024;

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export async function uploadPrizeImage(prizeId: string, file: File): Promise<Prize> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Image must be PNG, JPEG, WebP, or SVG.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Image must be 5 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const res = await api.upload<ApiResponse<Prize>>(
    adminCampaignApiPath(`/prizes/${encodeURIComponent(prizeId)}/image/upload`),
    formData,
    true
  );

  if (!res.data?.id) {
    throw new Error("Upload succeeded but prize data was not returned.");
  }

  return res.data;
}
