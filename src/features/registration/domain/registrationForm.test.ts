import { describe, expect, it } from "vitest";
import {
  DEFAULT_REGISTRATION_FORM_HEADER,
  registrationFormHeaderForSave,
  resolveRegistrationFormHeader,
} from "./registrationForm";

describe("registrationForm", () => {
  it("defaults when header is missing or blank", () => {
    expect(resolveRegistrationFormHeader(undefined)).toBe(DEFAULT_REGISTRATION_FORM_HEADER);
    expect(resolveRegistrationFormHeader("")).toBe(DEFAULT_REGISTRATION_FORM_HEADER);
    expect(resolveRegistrationFormHeader("   ")).toBe(DEFAULT_REGISTRATION_FORM_HEADER);
  });

  it("uses configured header when provided", () => {
    expect(resolveRegistrationFormHeader("Player Registration")).toBe("Player Registration");
  });

  it("trims header on save", () => {
    expect(registrationFormHeaderForSave("  Rider Details  ")).toBe("Rider Details");
  });
});
