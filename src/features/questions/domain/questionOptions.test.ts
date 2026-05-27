import { describe, expect, it } from "vitest";
import {
  defaultTrueFalseOptions,
  optionLabel,
  optionsToPayload,
  parseQuestionOption,
  parseQuestionOptions,
} from "./questionOptions";

describe("questionOptions", () => {
  it("parses legacy string options", () => {
    expect(parseQuestionOption("Steam")).toEqual({ label: "Steam" });
  });

  it("parses object options with imageUrl", () => {
    expect(parseQuestionOption({ label: "Steam", imageUrl: "https://cdn/x.png" })).toEqual({
      label: "Steam",
      imageUrl: "https://cdn/x.png",
    });
  });

  it("serializes options for API payload", () => {
    expect(
      optionsToPayload([
        { label: " A ", imageUrl: "https://cdn/x.png" },
        { label: "B" },
      ])
    ).toEqual([
      { label: "A", imageUrl: "https://cdn/x.png" },
      { label: "B" },
    ]);
  });

  it("defaults true/false labels", () => {
    expect(defaultTrueFalseOptions().map(optionLabel)).toEqual(["True", "False"]);
  });

  it("parses option arrays", () => {
    expect(parseQuestionOptions(["Yes", { label: "No" }])).toEqual([
      { label: "Yes" },
      { label: "No" },
    ]);
  });
});
