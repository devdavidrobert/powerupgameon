import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPlayerGeolocation, _resetGeolocationStateForTests } from "./requestPlayerGeolocation";

describe("requestPlayerGeolocation", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: vi.fn(),
      },
    });
    _resetGeolocationStateForTests();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    _resetGeolocationStateForTests();
  });

  it("retries with high accuracy after a low-accuracy failure", async () => {
    const getCurrentPosition = vi.mocked(navigator.geolocation.getCurrentPosition);
    getCurrentPosition
      .mockImplementationOnce((_ok, err) => {
        err?.({ code: 2 } as GeolocationPositionError);
      })
      .mockImplementationOnce((ok) => {
        ok?.({
          coords: { latitude: -1.2864, longitude: 36.8172 },
        } as GeolocationPosition);
      });

    const coords = await requestPlayerGeolocation();

    expect(coords).toEqual({ lat: -1.2864, lng: 36.8172 });
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
    expect(getCurrentPosition.mock.calls[0]?.[2]?.enableHighAccuracy).toBe(false);
    expect(getCurrentPosition.mock.calls[1]?.[2]?.enableHighAccuracy).toBe(true);
  });

  it("throws when every attempt fails", async () => {
    const getCurrentPosition = vi.mocked(navigator.geolocation.getCurrentPosition);
    getCurrentPosition.mockImplementation((_ok, err) => {
      err?.({ code: 2 } as GeolocationPositionError);
    });

    await expect(requestPlayerGeolocation()).rejects.toMatchObject({ code: 2 });
    expect(getCurrentPosition).toHaveBeenCalledTimes(2);
  });

  it("returns cached position without calling geolocation again within TTL", async () => {
    const getCurrentPosition = vi.mocked(navigator.geolocation.getCurrentPosition);
    getCurrentPosition.mockImplementationOnce((ok) => {
      ok?.({ coords: { latitude: 1, longitude: 2 } } as GeolocationPosition);
    });

    const first = await requestPlayerGeolocation();
    expect(first).toEqual({ lat: 1, lng: 2 });
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);

    // Second call hits cache; no additional browser geolocation probe (prevents repeated CoreLocation activity)
    const second = await requestPlayerGeolocation();
    expect(second).toEqual({ lat: 1, lng: 2 });
    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
  });

  it("does not re-invoke geolocation immediately after failure due to cooldown", async () => {
    const getCurrentPosition = vi.mocked(navigator.geolocation.getCurrentPosition);
    getCurrentPosition.mockImplementation((_ok, err) => {
      err?.({ code: 2 } as GeolocationPositionError);
    });

    await expect(requestPlayerGeolocation()).rejects.toMatchObject({ code: 2 });
    const callsAfterFirstFullAttempt = getCurrentPosition.mock.calls.length;
    expect(callsAfterFirstFullAttempt).toBe(2);

    // Immediate follow-up request fails fast without new getCurrentPosition (no new kCLError logs).
    // It rethrows the original failure (code 2) so user sees the proper geolocation error message.
    await expect(requestPlayerGeolocation()).rejects.toMatchObject({ code: 2 });
    expect(getCurrentPosition.mock.calls.length).toBe(callsAfterFirstFullAttempt);
  });
});
