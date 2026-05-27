import type { AdminRegistrationRow } from "@/services/adminRegistrationsApi";
import type { Submission } from "@/services/submissionService";

export type AdminLiveTopic = "registrations" | "submissions";

export type AdminLiveChange = "added" | "modified" | "removed";

export type AdminLiveEvent =
  | {
      topic: "registrations";
      change: AdminLiveChange;
      id: string;
      row?: AdminRegistrationRow;
    }
  | {
      topic: "submissions";
      change: AdminLiveChange;
      id: string;
      row?: Submission;
    };

export function parseAdminLiveTopics(raw: string | null): AdminLiveTopic[] {
  if (!raw?.trim()) return ["registrations", "submissions"];
  const allowed = new Set<AdminLiveTopic>(["registrations", "submissions"]);
  const topics = raw
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is AdminLiveTopic => allowed.has(part as AdminLiveTopic));
  return topics.length > 0 ? topics : ["registrations", "submissions"];
}
