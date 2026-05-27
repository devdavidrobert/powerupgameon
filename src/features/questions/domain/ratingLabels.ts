import type { RatingConfig } from "@/types/question";

/** Text shown under the low / high end of the rating scale. */
export function ratingEndpointLabel(
  label: string | undefined,
  bound: number
): string {
  const trimmed = label?.trim();
  return trimmed ? trimmed : String(bound);
}

export function ratingConfigWithLabels(config: RatingConfig | undefined): RatingConfig {
  const min = config?.min ?? 1;
  const max = config?.max ?? 5;
  const minLabel = config?.minLabel?.trim() || undefined;
  const maxLabel = config?.maxLabel?.trim() || undefined;
  return { min, max, minLabel, maxLabel };
}
