import { describe, expect, it } from "vitest";
import {
  emptyFormState,
  formStateToPayload,
} from "@/features/questions/application/questionFormState";

describe("formStateToPayload", () => {
  it("omits correctIndex when questionnaire mode is enabled", () => {
    const state = {
      ...emptyFormState(1),
      text: "How did you hear about us?",
      type: "multiple_choice" as const,
      acceptAnyAnswer: true,
      options: [
        { label: "Social media" },
        { label: "Friend" },
        { label: "Event" },
        { label: "Other" },
      ],
    };

    expect(formStateToPayload(state)).toEqual({
      text: "How did you hear about us?",
      type: "multiple_choice",
      options: [
        { label: "Social media" },
        { label: "Friend" },
        { label: "Event" },
        { label: "Other" },
      ],
      acceptAnyAnswer: true,
    });
  });

  it("includes correctIndex when questionnaire mode is disabled", () => {
    const state = {
      ...emptyFormState(1),
      text: "Pick the brand",
      type: "true_false" as const,
      acceptAnyAnswer: false,
      correctIndex: 1,
    };

    expect(formStateToPayload(state)).toMatchObject({
      acceptAnyAnswer: false,
      correctIndex: 1,
    });
  });

  it("sends correctIndices when multi-select is enabled", () => {
    const state = {
      ...emptyFormState(1),
      text: "Pick all that apply",
      type: "multiple_choice" as const,
      allowMultipleSelections: true,
      correctIndices: [0, 2],
      options: [
        { label: "A" },
        { label: "B" },
        { label: "C" },
        { label: "D" },
      ],
    };

    expect(formStateToPayload(state)).toEqual({
      text: "Pick all that apply",
      type: "multiple_choice",
      options: [{ label: "A" }, { label: "B" }, { label: "C" }, { label: "D" }],
      acceptAnyAnswer: false,
      allowMultipleSelections: true,
      correctIndices: [0, 2],
    });
  });
});
