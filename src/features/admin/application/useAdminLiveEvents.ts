import { useEffect, useRef } from "react";
import { getAdminCampaignSlug } from "@/lib/campaign";
import type { AdminLiveEvent, AdminLiveTopic } from "@/features/admin/domain/adminLiveEvent";
import {
  ADMIN_EVENT_RECONNECT_MS,
  connectAdminEventStream,
  sleep,
} from "@/features/admin/infrastructure/connectAdminEventStream";

export function useAdminLiveEvents(
  onEvent: (event: AdminLiveEvent) => void,
  enabled: boolean,
  topics: AdminLiveTopic[]
): void {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  const topicsKey = topics.join(",");

  useEffect(() => {
    if (!enabled || !getAdminCampaignSlug()) return;

    const abort = new AbortController();
    let cancelled = false;

    const run = async () => {
      while (!cancelled) {
        try {
          await connectAdminEventStream({
            topics,
            signal: abort.signal,
            onEvent: (event) => onEventRef.current(event),
          });
        } catch (error) {
          if (cancelled || abort.signal.aborted) return;
          console.error("Admin live event stream disconnected:", error);
        }

        if (cancelled || abort.signal.aborted) return;
        await sleep(ADMIN_EVENT_RECONNECT_MS);
      }
    };

    void run();

    return () => {
      cancelled = true;
      abort.abort();
    };
  }, [enabled, topicsKey, topics]);
}
