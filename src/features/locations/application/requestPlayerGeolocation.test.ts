import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPlayerGeolocation } from "./requestPlayerGeolocation";

describe("requestPlayerGeolocation", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: vi.fn(),
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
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
});
