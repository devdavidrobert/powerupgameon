import type { QuestionOption } from "@/types/question";

const DEFAULT_TRUE_FALSE: QuestionOption[] = [
  { label: "True" },
  { label: "False" },
];

/** Parse a single option from API (string legacy or `{ label, imageUrl? }`). */
export function parseQuestionOption(value: unknown): QuestionOption {
  if (typeof value === "string") {
    return { label: value };
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const label =
      typeof obj.label === "string"
        ? obj.label
        : typeof obj.text === "string"
          ? obj.text
          : "";
    const imageUrl =
      typeof obj.imageUrl === "string" && obj.imageUrl.trim()
        ? obj.imageUrl.trim()
        : undefined;
    return { label, imageUrl };
  }
  return { label: "" };
}

export function parseQuestionOptions(values: unknown[] | undefined | null): QuestionOption[] {
  return (values ?? []).map(parseQuestionOption);
}

export function defaultTrueFalseOptions(): QuestionOption[] {
  return DEFAULT_TRUE_FALSE.map((o) => ({ ...o }));
}

export function emptyMultipleChoiceOptions(count = 4): QuestionOption[] {
  return Array.from({ length: count }, () => ({ label: "" }));
}

export function optionLabel(option: QuestionOption): string {
  return option.label;
}

/** Serialize options for API payloads (omit empty imageUrl). */
export function optionsToPayload(options: QuestionOption[]): Array<{ label: string; imageUrl?: string }> {
  return options
    .map((o) => ({
      label: o.label.trim(),
      ...(o.imageUrl?.trim() ? { imageUrl: o.imageUrl.trim() } : {}),
    }))
    .filter((o) => o.label.length > 0);
}
