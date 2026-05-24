export interface PlayerOutcomeCopy {
  winTitle?: string | null;
  winMessage?: string | null;
  consolationTitle?: string | null;
  consolationMessage?: string | null;
  belowThresholdTitle?: string | null;
  belowThresholdMessage?: string | null;
  exitButtonLabel?: string | null;
  exitButtonUrl?: string | null;
}

export const DEFAULT_PLAYER_OUTCOME_COPY = {
  winTitle: "Congratulations!",
  winMessage:
    "Please screenshot this screen immediately and show it to our team to claim your prize!",
  consolationTitle: "So Close!",
  consolationMessage: "Thank you for your participation. Happy Holidays!",
  belowThresholdTitle: "Game Over",
  belowThresholdMessage: "Thank you for your participation. Happy Holidays!",
  exitButtonLabel: "",
  exitButtonUrl: "",
} as const;

export type ResolvedPlayerOutcomeCopy = {
  winTitle: string;
  winMessage: string;
  consolationTitle: string;
  consolationMessage: string;
  belowThresholdTitle: string;
  belowThresholdMessage: string;
  exitButtonLabel: string;
  exitButtonUrl: string;
};

function readOptionalString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
}

export function normalizePlayerOutcomeCopy(raw: unknown): PlayerOutcomeCopy {
  if (!raw || typeof raw !== "object") return {};

  const record = raw as Record<string, unknown>;
  return {
    winTitle: readOptionalString(record.winTitle),
    winMessage: readOptionalString(record.winMessage),
    consolationTitle: readOptionalString(record.consolationTitle),
    consolationMessage: readOptionalString(record.consolationMessage),
    belowThresholdTitle: readOptionalString(record.belowThresholdTitle),
    belowThresholdMessage: readOptionalString(record.belowThresholdMessage),
    exitButtonLabel: readOptionalString(record.exitButtonLabel),
    exitButtonUrl: readOptionalString(record.exitButtonUrl),
  };
}

export function resolvePlayerOutcomeCopy(
  copy?: PlayerOutcomeCopy | null
): ResolvedPlayerOutcomeCopy {
  const normalized = normalizePlayerOutcomeCopy(copy);

  return {
    winTitle: normalized.winTitle ?? DEFAULT_PLAYER_OUTCOME_COPY.winTitle,
    winMessage: normalized.winMessage ?? DEFAULT_PLAYER_OUTCOME_COPY.winMessage,
    consolationTitle: normalized.consolationTitle ?? DEFAULT_PLAYER_OUTCOME_COPY.consolationTitle,
    consolationMessage:
      normalized.consolationMessage ?? DEFAULT_PLAYER_OUTCOME_COPY.consolationMessage,
    belowThresholdTitle:
      normalized.belowThresholdTitle ?? DEFAULT_PLAYER_OUTCOME_COPY.belowThresholdTitle,
    belowThresholdMessage:
      normalized.belowThresholdMessage ?? DEFAULT_PLAYER_OUTCOME_COPY.belowThresholdMessage,
    exitButtonLabel: normalized.exitButtonLabel ?? DEFAULT_PLAYER_OUTCOME_COPY.exitButtonLabel,
    exitButtonUrl: normalized.exitButtonUrl ?? DEFAULT_PLAYER_OUTCOME_COPY.exitButtonUrl,
  };
}

export function playerOutcomeCopyForSave(copy: PlayerOutcomeCopy): PlayerOutcomeCopy {
  const normalized = normalizePlayerOutcomeCopy(copy);
  const payload: PlayerOutcomeCopy = {};

  if (normalized.winTitle) payload.winTitle = normalized.winTitle;
  if (normalized.winMessage) payload.winMessage = normalized.winMessage;
  if (normalized.consolationTitle) payload.consolationTitle = normalized.consolationTitle;
  if (normalized.consolationMessage) payload.consolationMessage = normalized.consolationMessage;
  if (normalized.belowThresholdTitle) payload.belowThresholdTitle = normalized.belowThresholdTitle;
  if (normalized.belowThresholdMessage) {
    payload.belowThresholdMessage = normalized.belowThresholdMessage;
  }
  if (normalized.exitButtonLabel) payload.exitButtonLabel = normalized.exitButtonLabel;
  if (normalized.exitButtonUrl) payload.exitButtonUrl = normalized.exitButtonUrl;

  return payload;
}

export function resolveExitButtonLabel(
  copy: ResolvedPlayerOutcomeCopy,
  fallbackLabel: string
): string {
  if (copy.exitButtonUrl) {
    return copy.exitButtonLabel.trim() || "Visit Site";
  }
  return fallbackLabel;
}
