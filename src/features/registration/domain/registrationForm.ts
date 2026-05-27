export const DEFAULT_REGISTRATION_FORM_HEADER = "Rider Details";

export function resolveRegistrationFormHeader(
  value: string | null | undefined
): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : DEFAULT_REGISTRATION_FORM_HEADER;
}

export function registrationFormHeaderForSave(value: string): string {
  return resolveRegistrationFormHeader(value);
}
