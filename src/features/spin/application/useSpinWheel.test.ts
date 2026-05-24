import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Prize } from "@/types/prize";

vi.mock("@/lib/apiClient", () => ({
  ApiError: class ApiError extends Error {
    code?: string;
    constructor(_status: number, code: string | undefined, message: string) {
      super(message);
      this.name = "ApiError";
      this.code = code;
    }
  },
}));

vi.mock("@/components/shared/ConfettiEffect", () => ({
  default: { trigger: vi.fn() },
}));

vi.mock("@/lib/campaign", () => ({
  getCampaignSlug: () => "test-campaign",
}));

const spinMock = vi.fn();
vi.mock("@/services/submissionService", () => ({
  submissionService: {
    spin: (...args: unknown[]) => spinMock(...args),
  },
}));

import { useSpinWheel, SPIN_TOKEN_KEY } from "../application/useSpinWheel";
import { ApiError } from "@/lib/apiClient";

const prizes: Prize[] = [
  { id: "p1", name: "Steam Can", order: 1, isRealPrize: true },
  { id: "p2", name: "So Close", order: 2, isRealPrize: false },
];

describe("useSpinWheel", () => {
  let rafCallbacks: FrameRequestCallback[];
  let rafId: number;
  const cancelAnimationFrameMock = vi.fn();

  beforeEach(() => {
    rafCallbacks = [];
    rafId = 0;
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      rafCallbacks.push(cb);
      rafId += 1;
      return rafId;
    });
    vi.stubGlobal("cancelAnimationFrame", cancelAnimationFrameMock);
    sessionStorage.clear();
    sessionStorage.setItem(SPIN_TOKEN_KEY, "test-token");
    spinMock.mockReset();
    cancelAnimationFrameMock.mockClear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function flushRaf() {
    const pending = [...rafCallbacks];
    rafCallbacks = [];
    pending.forEach((cb) => cb(performance.now()));
  }

  it("transitions idle to holding on spin and locks interaction", async () => {
    spinMock.mockImplementation(
      () => new Promise(() => {
        /* never resolves */
      })
    );

    const { result } = renderHook(() => useSpinWheel(prizes));

    act(() => {
      void result.current.spin();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe("holding");
    });
    expect(result.current.isInteractionLocked).toBe(true);
    expect(result.current.buttonLabel).toBe("Spinning...");
    expect(spinMock).toHaveBeenCalledTimes(1);
  });

  it("prevents duplicate API calls when spin is clicked twice", async () => {
    spinMock.mockImplementation(
      () => new Promise(() => {
        /* never resolves */
      })
    );

    const { result } = renderHook(() => useSpinWheel(prizes));

    act(() => {
      void result.current.spin();
      void result.current.spin();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe("holding");
    });
    expect(spinMock).toHaveBeenCalledTimes(1);
  });

  it("lands on prize after API success and cancels rAF", async () => {
    spinMock.mockResolvedValue({
      campaignSlug: "test-campaign",
      prize: { id: "p1", name: "Steam Can", order: 1, isRealPrize: true },
    });

    const { result } = renderHook(() => useSpinWheel(prizes));

    await act(async () => {
      void result.current.spin();
      await Promise.resolve();
    });

    act(() => {
      flushRaf();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe("landing");
    });

    expect(cancelAnimationFrameMock).toHaveBeenCalled();

    await waitFor(
      () => {
        expect(result.current.phase).toBe("done");
      },
      { timeout: 6000 }
    );

    expect(result.current.wonPrizeObj?.id).toBe("p1");
    expect(sessionStorage.getItem(SPIN_TOKEN_KEY)).toBeNull();
  });

  it("returns to idle on API error and re-enables button", async () => {
    spinMock.mockRejectedValue(new Error("network"));

    const { result } = renderHook(() => useSpinWheel(prizes));

    await act(async () => {
      void result.current.spin();
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.phase).toBe("idle");
    });
    expect(result.current.isInteractionLocked).toBe(false);
    expect(result.current.error).toContain("Spin failed");
    expect(cancelAnimationFrameMock).toHaveBeenCalled();
  });

  it("handles idempotent replay", async () => {
    spinMock.mockResolvedValue({
      campaignSlug: "test-campaign",
      prize: { id: "p2", name: "So Close", order: 2, isRealPrize: false },
      idempotent: true,
    });

    const { result } = renderHook(() => useSpinWheel(prizes));

    await act(async () => {
      void result.current.spin();
      await Promise.resolve();
    });

    await waitFor(
      () => {
        expect(result.current.phase).toBe("landing");
      },
      { timeout: 3000 }
    );
  });

  it.each([
    ["SPIN_TOKEN_INVALID", "expired"],
    ["SPIN_TOKEN_REQUIRED", "expired"],
    ["GEO_OUTSIDE_ZONE", "outside the allowed"],
    ["NO_CONSOLATION_PRIZES", "missing a consolation"],
    ["SPIN_POOL_EMPTY", "No prizes are available"],
    ["RATE_LIMITED", "Too many spin attempts"],
  ])("shows a clear message for %s", async (code, expected) => {
    spinMock.mockRejectedValue(
      new ApiError(429, code, code === "RATE_LIMITED" ? "Too many spin attempts. Please wait." : "Backend message")
    );

    const { result } = renderHook(() => useSpinWheel(prizes));

    await act(async () => {
      void result.current.spin();
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.error).toContain(expected);
    });
    expect(result.current.phase).toBe("idle");
  });
});
