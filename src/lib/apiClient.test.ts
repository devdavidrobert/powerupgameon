import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase", () => ({
  auth: { currentUser: null },
}));

import { ApiError, api, normalizePaginated } from "./apiClient";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("normalizePaginated", () => {
  it("accepts camelCase pagination fields", () => {
    expect(
      normalizePaginated<string[]>({
        success: true,
        data: ["a"],
        nextCursor: "next",
        hasMore: true,
      })
    ).toEqual({
      success: true,
      data: ["a"],
      nextCursor: "next",
      hasMore: true,
    });
  });

  it("accepts legacy snake_case pagination fields", () => {
    expect(
      normalizePaginated<string[]>({
        success: true,
        data: ["a"],
        next_cursor: "legacy",
        has_more: true,
      })
    ).toEqual({
      success: true,
      data: ["a"],
      nextCursor: "legacy",
      hasMore: true,
    });
  });

  it("maps 429 responses to RATE_LIMITED", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({ success: false, message: "Slow down." }),
      })
    );

    await expect(api.get("/test")).rejects.toMatchObject({
      status: 429,
      code: "RATE_LIMITED",
      message: "Slow down.",
    } satisfies Partial<ApiError>);
  });
});
