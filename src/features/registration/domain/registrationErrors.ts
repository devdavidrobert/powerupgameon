export const REGISTRATION_ERROR_CODES = [
  "SESSION_COOLDOWN",
  "NAME_TAKEN",
  "GEO_OUTSIDE_ZONE",
  "GEO_IP_MISMATCH",
  "DEVICE_ALREADY_USED",
  "IP_DEVICE_CONFLICT",
  "RATE_LIMITED",
] as const;

export type RegistrationErrorCode = (typeof REGISTRATION_ERROR_CODES)[number];

export function isKnownRegistrationError(code: string | undefined): code is RegistrationErrorCode {
  if (!code) return false;
  return (REGISTRATION_ERROR_CODES as readonly string[]).includes(code);
}

export function registrationErrorMessage(
  code: string | undefined,
  fallbackMessage?: string
): string {
  if (code === "RATE_LIMITED") {
    return fallbackMessage || "Too many registration attempts. Please wait and try again.";
  }
  if (isKnownRegistrationError(code)) {
    return fallbackMessage || "Registration could not be completed.";
  }
  return fallbackMessage || "Registration failed. Please check your internet connection.";
}
