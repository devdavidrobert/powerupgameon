import { afterEach, describe, expect, it, vi } from "vitest";

const { putMock } = vi.hoisted(() => ({
  putMock: vi.fn(),
}));

vi.mock("@/lib/apiClient", () => ({
  api: {
    put: putMock,
  },
}));

vi.mock("@/lib/campaign", () => ({
  adminCampaignApiPath: (path: string) => `/admin/campaign${path}`,
  campaignApiPath: (path: string) => `/campaign${path}`,
}));

import { questionService } from "./questionService";

afterEach(() => {
  putMock.mockReset();
});

describe("questionService.reorder", () => {
  it("updates each question with sequential order values", async () => {
    putMock.mockResolvedValue({ data: {} });

    await questionService.reorder(["q-c", "q-a", "q-b"]);

    expect(putMock).toHaveBeenCalledTimes(3);
    expect(putMock).toHaveBeenNthCalledWith(
      1,
      "/admin/campaign/questions/q-c",
      { order: 1 },
      true
    );
    expect(putMock).toHaveBeenNthCalledWith(
      2,
      "/admin/campaign/questions/q-a",
      { order: 2 },
      true
    );
    expect(putMock).toHaveBeenNthCalledWith(
      3,
      "/admin/campaign/questions/q-b",
      { order: 3 },
      true
    );
  });
});
