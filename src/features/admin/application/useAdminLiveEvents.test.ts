import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminLiveEvent } from "@/features/admin/domain/adminLiveEvent";
import { useAdminLiveEvents } from "./useAdminLiveEvents";

const connectAdminEventStream = vi.fn();
const sleep = vi.fn(async () => undefined);

vi.mock("@/features/admin/infrastructure/connectAdminEventStream", () => ({
  connectAdminEventStream: (...args: unknown[]) => connectAdminEventStream(...args),
  sleep: (...args: unknown[]) => sleep(...args),
  ADMIN_EVENT_RECONNECT_MS: 10,
}));

describe("useAdminLiveEvents", () => {
  beforeEach(() => {
    connectAdminEventStream.mockReset();
    sleep.mockClear();
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it("connects to the backend admin event stream", async () => {
    connectAdminEventStream.mockImplementation(
      async ({ onEvent }: { onEvent: (event: AdminLiveEvent) => void }) => {
        onEvent({
          topic: "submissions",
          change: "added",
          id: "session-1",
        });
        await new Promise(() => {});
      }
    );

    const onEvent = vi.fn();
    renderHook(() => useAdminLiveEvents(onEvent, true, ["submissions"]));

    await waitFor(() => {
      expect(connectAdminEventStream).toHaveBeenCalledWith(
        expect.objectContaining({ topics: ["submissions"] })
      );
    });

    await waitFor(() => {
      expect(onEvent).toHaveBeenCalledWith(
        expect.objectContaining({ topic: "submissions", id: "session-1" })
      );
    });
  });

  it("does not connect when disabled", () => {
    renderHook(() => useAdminLiveEvents(vi.fn(), false, ["registrations"]));
    expect(connectAdminEventStream).not.toHaveBeenCalled();
  });
});
