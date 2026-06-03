"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth } from "@/lib/firebase";
import {
  settingsService,
  type GeoEnforcement,
  type StaggerMode,
  type StaggerStep,
} from "@/services/settingsService";
import AdminBrandLogoEditor from "@/features/branding/presentation/AdminBrandLogoEditor";
import { normalizeBrandLogos, type BrandLogo } from "@/features/branding/domain/brandLogo";
import AdminPlayerOutcomeEditor from "@/features/playerOutcome/presentation/AdminPlayerOutcomeEditor";
import {
  normalizePlayerOutcomeCopy,
  playerOutcomeCopyForSave,
  type PlayerOutcomeCopy,
} from "@/features/playerOutcome/domain/playerOutcomeCopy";
import {
  DEFAULT_REGISTRATION_FORM_HEADER,
  registrationFormHeaderForSave,
  resolveRegistrationFormHeader,
} from "@/features/registration/domain/registrationForm";
import {
  ipRateLimitMinutesFromSecs,
  ipRateLimitSecsFromMinutes,
  validateIpRateLimitMinutes,
} from "@/features/settings/domain/ipRateLimit";
import {
  formatUtcOffsetLabel,
  staggerActiveHoursForSave,
  staggerActiveHoursFromApi,
  type StaggerActiveHoursSettings,
  validateStaggerActiveHours,
} from "@/features/settings/domain/staggerActiveHours";

function toDatetimeLocalValue(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function toMillisFromLocalInput(local: string): number | null {
  if (!local) return null;
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return null;
  return d.getTime();
}

export default function SettingsPage() {
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [geoEnforcement, setGeoEnforcement] = useState<GeoEnforcement>("reject");
  const [staggerMode, setStaggerMode] = useState<StaggerMode>("linear");
  const [staggerRows, setStaggerRows] = useState<Array<{ releaseAt: string; releasePercent: string }>>([]);
  const [staggerActiveHours, setStaggerActiveHours] = useState<StaggerActiveHoursSettings>(() =>
    staggerActiveHoursFromApi({})
  );
  const [spinPassPercent, setSpinPassPercent] = useState("100");
  const [brandLogos, setBrandLogos] = useState<BrandLogo[]>([]);
  const [playerOutcomeCopy, setPlayerOutcomeCopy] = useState<PlayerOutcomeCopy>({});
  const [registrationFormHeader, setRegistrationFormHeader] = useState(
    DEFAULT_REGISTRATION_FORM_HEADER
  );
  const [ipRateLimitMinutes, setIpRateLimitMinutes] = useState("60");
  const [isSaving, setIsSaving] = useState(false);

  const fetchSettings = useCallback(async () => {
    try {
      const data = await settingsService.get();
      setStartTime(toDatetimeLocalValue(data.challengeStartTime));
      setEndTime(toDatetimeLocalValue(data.challengeEndTime));
      setGeoEnforcement(data.geoEnforcement ?? "reject");
      setStaggerMode(data.staggerMode ?? "linear");
      setSpinPassPercent(String(data.spinPassPercent ?? 100));
      setBrandLogos(normalizeBrandLogos(data.brandLogos));
      setPlayerOutcomeCopy(normalizePlayerOutcomeCopy(data.playerOutcomeCopy));
      setRegistrationFormHeader(
        resolveRegistrationFormHeader(data.registrationFormHeader)
      );
      setIpRateLimitMinutes(String(ipRateLimitMinutesFromSecs(data.ipRateLimitWindowSecs)));
      setStaggerRows(
        (data.staggerSchedule ?? []).map((step) => ({
          releaseAt: toDatetimeLocalValue(step.releaseAt),
          releasePercent: String(Math.round(step.releasePercent * 100)),
        }))
      );
      setStaggerActiveHours(staggerActiveHoursFromApi(data));
    } catch (e) {
      console.error("Error fetching settings:", e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) void fetchSettings();
      else setLoading(false);
    });
    return unsub;
  }, [fetchSettings]);

  const saveSettings = async () => {
    const startMs = toMillisFromLocalInput(startTime);
    const endMs = toMillisFromLocalInput(endTime);

    if (startMs !== null && endMs !== null && endMs <= startMs) {
      alert("End time must be after start time.");
      return;
    }

    const spinPass = Number(spinPassPercent);
    if (Number.isNaN(spinPass) || spinPass < 0 || spinPass > 100) {
      alert("Spin pass score must be between 0 and 100.");
      return;
    }

    const ipMinutes = Number(ipRateLimitMinutes);
    const ipRateLimitError = validateIpRateLimitMinutes(ipMinutes);
    if (ipRateLimitError) {
      alert(ipRateLimitError);
      return;
    }

    const activeHoursError = validateStaggerActiveHours(staggerActiveHours);
    if (activeHoursError) {
      alert(activeHoursError);
      return;
    }

    let staggerSchedule: StaggerStep[] | null = null;
    if (staggerMode === "stepped") {
      if (staggerRows.length === 0) {
        alert("Add at least one stagger schedule step.");
        return;
      }

      const parsed = staggerRows.map((row) => ({
        releaseAt: toMillisFromLocalInput(row.releaseAt),
        releasePercent: Number(row.releasePercent) / 100,
      }));
      if (parsed.some((row) => row.releaseAt === null || Number.isNaN(row.releasePercent))) {
        alert("Every stagger step needs a release time and percentage.");
        return;
      }
      if (parsed.some((row) => row.releasePercent < 0 || row.releasePercent > 1)) {
        alert("Stagger release percentages must be between 0 and 100.");
        return;
      }
      staggerSchedule = parsed
        .map((row) => ({
          releaseAt: row.releaseAt as number,
          releasePercent: row.releasePercent,
        }))
        .sort((a, b) => a.releaseAt - b.releaseAt);
    }

    setIsSaving(true);
    try {
      await settingsService.update({
        challengeStartTime: startMs,
        challengeEndTime: endMs,
        spinPassPercent: spinPass,
        geoEnforcement,
        staggerMode,
        staggerSchedule,
        brandLogos: brandLogos,
        playerOutcomeCopy: playerOutcomeCopyForSave(playerOutcomeCopy),
        registrationFormHeader: registrationFormHeaderForSave(registrationFormHeader),
        ipRateLimitWindowSecs: ipRateLimitSecsFromMinutes(ipMinutes),
        ...staggerActiveHoursForSave(staggerActiveHours),
      });
      await fetchSettings();
      alert("Settings updated successfully!");
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Unknown error";
      alert("Error saving settings: " + message);
    } finally {
      setIsSaving(false);
    }
  };

  const addStaggerRow = () => {
    setStaggerRows((prev) => [...prev, { releaseAt: "", releasePercent: "100" }]);
  };

  const updateStaggerRow = (
    index: number,
    key: "releaseAt" | "releasePercent",
    value: string
  ) => {
    setStaggerRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  };

  const removeStaggerRow = (index: number) => {
    setStaggerRows((prev) => prev.filter((_, i) => i !== index));
  };

  const clearTimers = async () => {
    if (!confirm("Clear ALL timers? The game will be open indefinitely.")) return;
    setStartTime("");
    setEndTime("");
    setIsSaving(true);
    try {
      await settingsService.clearTimers();
      await fetchSettings();
      alert("Timers removed.");
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Loading...</div>;
  }
  if (!user) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">Access Denied</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Steam"
              className="h-8"
            />
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">System Settings</h1>
          </div>
          <div className="flex gap-4">
            <a href="/admin/campaign" className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase">
              ← Dashboard
            </a>
            <button type="button" onClick={() => signOutAdmin()} className="text-xs font-bold text-red-600 uppercase">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 pb-28 space-y-6">
        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              🤝 Brand logos
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Logos shown on the public challenge form. Upload up to two partner brands and choose
              which appears first.
            </p>
          </div>
          <AdminBrandLogoEditor
            logos={brandLogos}
            onChange={setBrandLogos}
            disabled={isSaving}
          />
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              📝 Registration form
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Heading shown at the top of the first step where players enter their name.
            </p>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Form header
            </label>
            <input
              value={registrationFormHeader}
              onChange={(e) => setRegistrationFormHeader(e.target.value)}
              placeholder={DEFAULT_REGISTRATION_FORM_HEADER}
              className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
            />
            <p className="text-[10px] text-slate-400 mt-2 font-medium">
              Default: {DEFAULT_REGISTRATION_FORM_HEADER}
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              🎉 Player outcome copy
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Customize the final messages shown when players win a prize, land on a consolation
              segment, or fail to reach the spin threshold.
            </p>
          </div>
          <AdminPlayerOutcomeEditor
            copy={playerOutcomeCopy}
            onChange={setPlayerOutcomeCopy}
            disabled={isSaving}
          />
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              🎯 Spin requirement
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Minimum score on gradable questions (multiple choice and true/false with a marked
              correct answer). Open input, rating, and questionnaire-style choice questions do not
              affect this score.
            </p>
          </div>
          <div className="mb-8">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Required score (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={spinPassPercent}
              onChange={(e) => setSpinPassPercent(e.target.value)}
              className="w-full max-w-xs bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
            />
          </div>
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              🛡️ Play-again cooldown
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              How long a player must wait before the same IP can register, submit, or spin again on
              this campaign. Attempt limits per action are configured in the API environment
              (REGISTRATION_RATE_LIMIT_MAX, SUBMISSION_RATE_LIMIT_MAX, SPIN_RATE_LIMIT_MAX).
            </p>
          </div>
          <div className="mb-2">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              Play again after (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={10080}
              value={ipRateLimitMinutes}
              onChange={(e) => setIpRateLimitMinutes(e.target.value)}
              className="w-full max-w-xs bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
            />
            <p className="text-[10px] text-slate-400 mt-2 font-medium">
              Default is 60 minutes (1 hour). Set to 1440 for 24 hours. Minimum 1 minute, maximum 7
              days.
            </p>
          </div>
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
              ⏱️ Game Schedule
            </h2>
            <p className="text-slate-500 text-xs font-medium mt-1">Automate when the game opens and closes.</p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Opens At (Start Time)
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
              />
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                * Users see a &quot;Coming Soon&quot; screen before this time.
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Closes At (End Time)
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
              />
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                * When this time is reached, the game will automatically close and show a &quot;Thank You&quot;
                message.
              </p>
            </div>

            <div className="flex gap-3 pt-4">
              {(startTime || endTime) && (
                <button
                  onClick={() => void clearTimers()}
                  disabled={isSaving}
                  className="bg-red-50 text-red-600 border border-red-100 py-3 px-6 font-bold text-sm uppercase tracking-widest hover:bg-red-100 transition-colors"
                >
                  Clear Timers
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Geo Enforcement</h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Choose how registration handles geofence and IP location mismatches.
            </p>
          </div>
          <select
            value={geoEnforcement}
            onChange={(e) => setGeoEnforcement(e.target.value as GeoEnforcement)}
            className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
          >
            <option value="reject">Reject mismatches</option>
            <option value="flag">Allow and flag mismatches</option>
          </select>
          <p className="text-[10px] text-slate-400 mt-2 font-medium">
            Geofences are configured in Locations. Flag mode keeps suspicious entries visible in admin tables.
          </p>
        </section>

        <section className="bg-white border border-slate-200 shadow-sm p-8 rounded-sm">
          <div className="mb-6 border-b border-slate-100 pb-4">
            <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Prize Stagger</h2>
            <p className="text-slate-500 text-xs font-medium mt-1">
              Control how much real-prize inventory is released over time.
            </p>
          </div>

          <div className="space-y-6">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Stagger Mode
              </label>
              <select
                value={staggerMode}
                onChange={(e) => {
                  const next = e.target.value as StaggerMode;
                  setStaggerMode(next);
                  if (next !== "stepped") {
                    setStaggerRows([]);
                  }
                }}
                className="w-full bg-slate-50 border border-slate-200 p-4 text-slate-900 font-bold focus:outline-none focus:border-blue-900 transition-colors rounded-sm"
              >
                <option value="linear">Linear release</option>
                <option value="stepped">Stepped schedule</option>
                <option value="immediate">Immediate release</option>
              </select>
              <p className="text-[10px] text-slate-400 mt-2 font-medium">
                Linear releases steadily across the challenge window. Immediate releases all inventory now.
              </p>
            </div>

            <div className="border border-slate-200 bg-slate-50/80 p-4 space-y-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={staggerActiveHours.enabled}
                  onChange={(e) =>
                    setStaggerActiveHours((prev) => ({ ...prev, enabled: e.target.checked }))
                  }
                  className="mt-1 w-4 h-4 text-blue-900"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-800">
                    Daytime active hours only
                  </span>
                  <span className="block text-xs text-slate-500 mt-1">
                    Prize release (linear, stepped, or immediate) only counts time inside this
                    daily window. Outside these hours, linear/stepped progress pauses and immediate
                    inventory is unavailable.
                  </span>
                </span>
              </label>

              {staggerActiveHours.enabled ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Opens daily at
                    </label>
                    <input
                      type="time"
                      value={staggerActiveHours.start}
                      onChange={(e) =>
                        setStaggerActiveHours((prev) => ({ ...prev, start: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-200 p-3 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Closes daily at
                    </label>
                    <input
                      type="time"
                      value={staggerActiveHours.end}
                      onChange={(e) =>
                        setStaggerActiveHours((prev) => ({ ...prev, end: e.target.value }))
                      }
                      className="w-full bg-white border border-slate-200 p-3 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                      Timezone
                    </label>
                    <p className="w-full bg-white border border-slate-200 p-3 text-slate-700 font-bold rounded-sm">
                      {formatUtcOffsetLabel(staggerActiveHours.utcOffsetMinutes)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-2 font-medium">
                      Uses your browser timezone when saving. Adjust your system clock if this
                      campaign runs in a different region.
                    </p>
                  </div>
                </div>
              ) : null}
            </div>

            {staggerMode === "stepped" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Schedule Steps</h3>
                  <button
                    type="button"
                    onClick={addStaggerRow}
                    className="bg-slate-900 text-white px-4 py-2 text-xs font-bold uppercase tracking-widest hover:bg-slate-800"
                  >
                    Add Step
                  </button>
                </div>

                {staggerRows.map((row, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-[1fr_140px_auto] gap-3 items-end">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Release At
                      </label>
                      <input
                        type="datetime-local"
                        value={row.releaseAt}
                        onChange={(e) => updateStaggerRow(index, "releaseAt", e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-3 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Percent
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={row.releasePercent}
                        onChange={(e) => updateStaggerRow(index, "releasePercent", e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 p-3 text-slate-900 font-bold focus:outline-none focus:border-blue-900 rounded-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => removeStaggerRow(index)}
                      className="bg-red-50 text-red-600 border border-red-100 px-4 py-3 text-xs font-bold uppercase tracking-widest hover:bg-red-100"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {staggerRows.length === 0 && (
                  <div className="border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                    No schedule steps yet.
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <div className="sticky bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-6 py-4">
          <button
            type="button"
            onClick={() => void saveSettings()}
            disabled={isSaving}
            className="w-full bg-blue-900 text-white py-4 px-6 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/10 disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save All Settings"}
          </button>
        </div>
      </div>
    </div>
  );
}
