export interface StaggerActiveHoursSettings {
  enabled: boolean;
  start: string;
  end: string;
  utcOffsetMinutes: number;
}

export const DEFAULT_STAGGER_ACTIVE_HOURS: StaggerActiveHoursSettings = {
  enabled: false,
  start: "09:00",
  end: "18:00",
  utcOffsetMinutes: -new Date().getTimezoneOffset(),
};

export function browserUtcOffsetMinutes(): number {
  return -new Date().getTimezoneOffset();
}

export function normalizeStaggerActiveHours(
  settings: Partial<StaggerActiveHoursSettings> | null | undefined
): StaggerActiveHoursSettings {
  return {
    enabled: settings?.enabled === true,
    start: settings?.start?.trim() || DEFAULT_STAGGER_ACTIVE_HOURS.start,
    end: settings?.end?.trim() || DEFAULT_STAGGER_ACTIVE_HOURS.end,
    utcOffsetMinutes:
      typeof settings?.utcOffsetMinutes === "number"
        ? settings.utcOffsetMinutes
        : browserUtcOffsetMinutes(),
  };
}

export function validateStaggerActiveHours(
  settings: StaggerActiveHoursSettings
): string | null {
  if (!settings.enabled) return null;

  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (!timePattern.test(settings.start) || !timePattern.test(settings.end)) {
    return "Active hours must use HH:MM format (24-hour clock).";
  }

  const [startH, startM] = settings.start.split(":").map(Number);
  const [endH, endM] = settings.end.split(":").map(Number);
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (endMinutes <= startMinutes) {
    return "Active hours end time must be after the start time.";
  }

  if (settings.utcOffsetMinutes < -720 || settings.utcOffsetMinutes > 840) {
    return "Timezone offset is out of range.";
  }

  return null;
}

export function staggerActiveHoursFromApi(data: {
  staggerActiveHoursEnabled?: boolean;
  staggerActiveHoursStart?: string | null;
  staggerActiveHoursEnd?: string | null;
  staggerActiveHoursUtcOffsetMinutes?: number | null;
}): StaggerActiveHoursSettings {
  return normalizeStaggerActiveHours({
    enabled: data.staggerActiveHoursEnabled === true,
    start: data.staggerActiveHoursStart ?? DEFAULT_STAGGER_ACTIVE_HOURS.start,
    end: data.staggerActiveHoursEnd ?? DEFAULT_STAGGER_ACTIVE_HOURS.end,
    utcOffsetMinutes:
      data.staggerActiveHoursUtcOffsetMinutes ?? browserUtcOffsetMinutes(),
  });
}

export function staggerActiveHoursForSave(settings: StaggerActiveHoursSettings) {
  if (!settings.enabled) {
    return { staggerActiveHoursEnabled: false };
  }

  return {
    staggerActiveHoursEnabled: true,
    staggerActiveHoursStart: settings.start,
    staggerActiveHoursEnd: settings.end,
    staggerActiveHoursUtcOffsetMinutes: settings.utcOffsetMinutes,
  };
}

export function formatUtcOffsetLabel(minutes: number): string {
  const sign = minutes >= 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const mins = abs % 60;
  return mins === 0 ? `UTC${sign}${hours}` : `UTC${sign}${hours}:${String(mins).padStart(2, "0")}`;
}
