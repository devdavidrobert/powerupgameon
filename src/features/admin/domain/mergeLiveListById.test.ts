import { describe, expect, it } from "vitest";
import { mergeLiveListById } from "./mergeLiveListById";

describe("mergeLiveListById", () => {
  it("prepends new rows and updates existing rows by id", () => {
    const existing = [
      { id: "a", status: "incomplete" as const, fullName: "Alice" },
      { id: "b", status: "completed" as const, fullName: "Bob" },
    ];
    const fresh = [
      { id: "c", status: "incomplete" as const, fullName: "Carol" },
      { id: "a", status: "completed" as const, fullName: "Alice Updated" },
    ];

    expect(mergeLiveListById(existing, fresh)).toEqual([
      { id: "c", status: "incomplete", fullName: "Carol" },
      { id: "a", status: "completed", fullName: "Alice Updated" },
      { id: "b", status: "completed", fullName: "Bob" },
    ]);
  });

  it("returns existing list when fresh page is empty", () => {
    const existing = [{ id: "a", value: 1 }];
    expect(mergeLiveListById(existing, [])).toBe(existing);
  });
});
