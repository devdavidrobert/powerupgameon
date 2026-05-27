import { api } from "@/lib/apiClient";
import { adminCampaignApiPath } from "@/lib/campaign";
import type { AdminQuestion } from "@/types/question";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
const MAX_BYTES = 2 * 1024 * 1024;

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export async function uploadQuestionOptionImage(
  questionId: string,
  optionIndex: number,
  file: File
): Promise<AdminQuestion> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error("Image must be PNG, JPEG, WebP, or SVG.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Image must be 2 MB or smaller.");
  }

  const formData = new FormData();
  formData.append("file", file);

  const res = await api.upload<ApiResponse<AdminQuestion>>(
    adminCampaignApiPath(
      `/questions/${encodeURIComponent(questionId)}/options/${optionIndex}/image/upload`
    ),
    formData,
    true
  );

  if (!res.data?.id && !res.data?.text) {
    throw new Error("Upload succeeded but question data was not returned.");
  }

  return res.data;
}
