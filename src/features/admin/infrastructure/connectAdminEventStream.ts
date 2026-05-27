import { auth } from "@/lib/firebase";
import type { AdminLiveEvent, AdminLiveTopic } from "@/features/admin/domain/adminLiveEvent";
import { adminCampaignApiPath } from "@/lib/campaign";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const RECONNECT_MS = 3_000;

function parseSseChunk(chunk: string): AdminLiveEvent | null {
  const dataLine = chunk
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.startsWith("data:"));
  if (!dataLine) return null;

  const payload = dataLine.slice(5).trim();
  if (!payload) return null;

  return JSON.parse(payload) as AdminLiveEvent;
}

export async function connectAdminEventStream(options: {
  topics: AdminLiveTopic[];
  signal: AbortSignal;
  onEvent: (event: AdminLiveEvent) => void;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated.");

  const token = await user.getIdToken();
  const params = new URLSearchParams({ topics: options.topics.join(",") });
  const url = `${BASE_URL}${adminCampaignApiPath(`/admin/events?${params.toString()}`)}`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    credentials: "include",
    signal: options.signal,
  });

  if (!response.ok) {
    throw new Error(`Event stream failed (${response.status}).`);
  }
  if (!response.body) {
    throw new Error("Event stream returned no body.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";

    for (const chunk of chunks) {
      try {
        const event = parseSseChunk(chunk);
        if (event) options.onEvent(event);
      } catch (error) {
        console.error("Invalid admin live event payload:", error);
      }
    }
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const ADMIN_EVENT_RECONNECT_MS = RECONNECT_MS;
