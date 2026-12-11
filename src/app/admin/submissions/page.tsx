// src/app/admin/submissions/page.tsx
"use client";

import { useState, useEffect, useCallback, useMemo, Fragment } from "react";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useAdminLiveEvents } from "@/features/admin/application/useAdminLiveEvents";
import type { AdminLiveEvent } from "@/features/admin/domain/adminLiveEvent";
import { mergeLiveListById } from "@/features/admin/domain/mergeLiveListById";
import { signOutAdmin } from "@/lib/adminSession";
import { submissionService, type Submission } from "@/services/submissionService";
import { prizeService } from "@/services/prizeService";
import { questionService } from "@/services/questionService";
import { inventoryService, type InventoryRow } from "@/services/inventoryService";
import { locationService, type Location } from "@/services/locationService";
import { raffleService, type RaffleWinner } from "@/services/raffleService";
import {
  buildPrizeInventoryCards,
  type PrizeInventoryCard,
} from "@/features/inventory/domain/prizeInventoryCards";
import { formatSubmissionAnswers } from "@/features/submissions/domain/formatSubmissionAnswers";
import type { Prize } from "@/types/prize";
import type { Question } from "@/types/question";

type PrizeDisplay =
  | { kind: "pending"; label: string }
  | { kind: "none"; label: string }
  | { kind: "real"; label: string }
  | { kind: "consolation"; label: string }
  | { kind: "unknown"; label: string };

function prizeDisplayForSubmission(
  sub: { prize: string; prizeId?: string; isRealPrize?: boolean },
  prizesById: Map<string, Prize>,
  prizesByName: Map<string, Prize>
): PrizeDisplay {
  const raw = sub.prize?.trim() ?? "";
  if (raw === "pending") return { kind: "pending", label: "Pending spin" };
  if (raw === "Nothing") return { kind: "none", label: "No prize (did not qualify)" };

  const fromCatalog =
    (sub.prizeId ? prizesById.get(sub.prizeId) : undefined) ??
    (raw ? prizesByName.get(raw) : undefined);

  const label = raw || fromCatalog?.name || "—";
  if (sub.isRealPrize === false || fromCatalog?.isRealPrize === false) {
    return { kind: "consolation", label };
  }
  if (sub.isRealPrize === true || fromCatalog?.isRealPrize === true || raw) {
    return { kind: "real", label };
  }
  return { kind: "unknown", label };
}

function submissionHasFulfillablePrize(
  sub: { prize: string; prizeId?: string; isRealPrize?: boolean },
  prizesById: Map<string, Prize>,
  prizesByName: Map<string, Prize>
) {
  const display = prizeDisplayForSubmission(sub, prizesById, prizesByName);
  return display.kind === "real" || display.kind === "consolation";
}

function countRealWinsByPrizeId(
  submissions: Submission[],
  prizesById: Map<string, Prize>,
  prizesByName: Map<string, Prize>
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const sub of submissions) {
    const display = prizeDisplayForSubmission(sub, prizesById, prizesByName);
    if (display.kind !== "real") continue;
    const prizeId = sub.prizeId ?? prizesByName.get(display.label)?.id;
    if (!prizeId) continue;
    counts[prizeId] = (counts[prizeId] ?? 0) + 1;
  }
  return counts;
}

function isRealPrizeCatalogEntry(p: Prize): boolean {
  return p.isRealPrize !== false;
}

function PrizeInventoryCardGrid({ cards }: { cards: PrizeInventoryCard[] }) {
  if (cards.length === 0) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {cards.map((card) => {
        const {
          prizeId,
          prizeName,
          awarded,
          cap,
          remaining,
          configured,
          usesStagger,
          totalQuantity,
          isMaxed,
        } = card;

        return (
          <div
            key={prizeId}
            className={`p-4 rounded-sm border ${
              isMaxed
                ? "bg-red-50 border-red-100"
                : configured
                  ? "bg-green-50 border-green-100"
                  : "bg-slate-50 border-slate-200"
            } transition-all`}
          >
            <div
              className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1 truncate"
              title={prizeName}
            >
              {prizeName}
            </div>
            <div className="flex items-baseline gap-1">
              <span
                className={`text-2xl font-black ${
                  isMaxed
                    ? "text-red-600"
                    : configured
                      ? "text-green-700"
                      : "text-slate-600"
                }`}
              >
                {awarded}
              </span>
              <span className="text-xs font-bold text-slate-400">
                / {configured ? cap : "—"}
              </span>
            </div>
            {configured && (
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1 block">
                {remaining} left
              </span>
            )}
            {usesStagger && (
              <span className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mt-0.5 block">
                {totalQuantity} total (staggered)
              </span>
            )}
            {isMaxed && (
              <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider mt-1 block">
                Max Reached
              </span>
            )}
            {!configured && (
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1 block">
                No inventory slots
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function SubmissionsPage() {
  const router = useRouter();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [user, setUser] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);

  const [showRaffle, setShowRaffle] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const [inventoryRows, setInventoryRows] = useState<InventoryRow[]>([]);
  const [filterRealOnly, setFilterRealOnly] = useState(false);
  const [filterLocationId, setFilterLocationId] = useState<string>("all");
  const [locations, setLocations] = useState<Location[]>([]);
  const [allPrizes, setAllPrizes] = useState<Prize[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [expandedAnswerIds, setExpandedAnswerIds] = useState<Set<string>>(new Set());

  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [updatingPrizeGivenId, setUpdatingPrizeGivenId] = useState<string | null>(null);

  const [winnerCount, setWinnerCount] = useState<number>(1);
  const [minScoreFilter, setMinScoreFilter] = useState<number>(0);
  const [prizeOnlyFilter, setPrizeOnlyFilter] = useState<boolean>(false);
  const [winners, setWinners] = useState<RaffleWinner[]>([]);
  const [showWinnersModal, setShowWinnersModal] = useState(false);
  const [isRandomizing, setIsRandomizing] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubAuth;
  }, []);

  const loadInventory = useCallback(async () => {
    try {
      const rows = await inventoryService.list();
      setInventoryRows(rows);
    } catch (e) {
      console.error("Error fetching inventory for KPI", e);
    }
  }, []);

  const loadAllSubmissions = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!options?.silent) setListLoading(true);
      const acc: Submission[] = [];
      let cursor: string | null | undefined;
      try {
        do {
          const page = await submissionService.listPage(100, cursor);
          acc.push(...page.data);
          cursor = page.hasMore && page.nextCursor ? page.nextCursor : undefined;
        } while (cursor);
        setSubmissions(acc);
        await loadInventory();
      } catch (e) {
        console.error(e);
        if (!options?.silent) alert("Failed to load submissions.");
      } finally {
        if (!options?.silent) setListLoading(false);
      }
    },
    [loadInventory]
  );

  const handleLiveEvent = useCallback(
    (event: AdminLiveEvent) => {
      if (event.topic !== "submissions") return;

      if (event.change === "removed") {
        setSubmissions((prev) => prev.filter((row) => row.id !== event.id));
        void loadInventory();
        return;
      }

      if (event.row) {
        setSubmissions((prev) => mergeLiveListById(prev, [event.row!]));
        void loadInventory();
      }
    },
    [loadInventory]
  );

  useEffect(() => {
    if (!user) return;
    loadAllSubmissions();
  }, [user, loadAllSubmissions]);

  useAdminLiveEvents(handleLiveEvent, Boolean(user), ["submissions"]);

  useEffect(() => {
    if (!user) return;
    const loadPrizes = async () => {
      try {
        const prizes = await prizeService.getAllAdmin();
        setAllPrizes(prizes);
      } catch (e) {
        console.error("Error fetching prizes for filter", e);
      }
    };
    loadPrizes();
  }, [user]);

  useEffect(() => {
    if (!user) return;
    questionService
      .getAllAdminFull()
      .then((list) =>
        setQuestions([...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)))
      )
      .catch((e) => console.error("Error fetching questions for answers", e));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    locationService
      .list()
      .then(setLocations)
      .catch((e) => console.error("Error fetching locations", e));
  }, [user]);

  const toggleAnswersExpanded = (id: string) => {
    setExpandedAnswerIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  useEffect(() => {
    if (!user) return;
    loadInventory();
  }, [user, loadInventory]);

  const realPrizesForKpi = useMemo(
    () =>
      allPrizes
        .filter((p) => p.id && isRealPrizeCatalogEntry(p))
        .sort((a, b) => a.order - b.order),
    [allPrizes]
  );

  const prizeInventoryCards = useMemo(() => {
    const locationId =
      filterLocationId === "all" ? undefined : filterLocationId;
    const scopedSubmissions = locationId
      ? submissions.filter((s) => s.locationId === locationId)
      : submissions;
    const prizesById = new Map(allPrizes.filter((p) => p.id).map((p) => [p.id, p]));
    const prizesByName = new Map(allPrizes.map((p) => [p.name, p]));
    const winsByPrizeId = countRealWinsByPrizeId(
      scopedSubmissions,
      prizesById,
      prizesByName
    );
    return buildPrizeInventoryCards(
      realPrizesForKpi,
      inventoryRows,
      winsByPrizeId,
      locationId
    );
  }, [
    realPrizesForKpi,
    inventoryRows,
    submissions,
    allPrizes,
    filterLocationId,
  ]);

  const formatSubmitted = (sub: Submission) => {
    if (!sub.submittedAt) return { d: "", t: "" };
    const dt = new Date(sub.submittedAt);
    return { d: dt.toLocaleDateString(), t: dt.toLocaleTimeString() };
  };

  const downloadCSV = (data: Submission[], filename: string) => {
    if (data.length === 0) return;
    const questionColumns = questions.map((question, index) =>
      question.text?.trim() || `Question ${index + 1}`
    );
    const headers = [
      "ID",
      "Full Name",
      "Score",
      "Total",
      "Percentage",
      "Prize",
      "Prize Type",
      "Prize Given",
      "Geo Status",
      "Location",
      "Date",
      "Time",
      ...questionColumns,
    ];
    const csvCell = (value: unknown) => {
      let text = value === null || value === undefined ? "" : String(value);
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    const prizesById = new Map(allPrizes.filter((p) => p.id).map((p) => [p.id, p]));
    const prizesByName = new Map(allPrizes.map((p) => [p.name, p]));
    const rows = data.map((sub) => {
      const { d, t } = formatSubmitted(sub);
      const prize = prizeDisplayForSubmission(sub, prizesById, prizesByName);
      const prizeType =
        prize.kind === "real"
          ? "Real"
          : prize.kind === "consolation"
            ? "Consolation"
            : prize.kind === "pending"
              ? "Pending"
              : prize.kind === "none"
                ? "None"
                : "";
      const locationLabel =
        sub.locationName ||
        locations.find((l) => l.id === sub.locationId)?.name ||
        sub.locationId ||
        "";
      const answers = formatSubmissionAnswers(questions, sub.answers).map(
        (answer) => answer.answerLabel
      );
      return [
        sub.id,
        `"${sub.fullName}"`,
        sub.score,
        sub.total,
        `${sub.percentage}%`,
        prize.label,
        prizeType,
        submissionHasFulfillablePrize(sub, prizesById, prizesByName)
          ? sub.prizeGiven
            ? "Yes"
            : "No"
          : "",
        sub.geoStatus || "",
        `"${locationLabel}"`,
        d,
        t,
        ...questionColumns.map((_, index) => answers[index] ?? ""),
      ];
    });
    const csvContent = [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadWinnersCSV = (data: RaffleWinner[], filename: string) => {
    if (data.length === 0) return;
    const headers = ["ID", "Full Name", "Score", "Percentage", "Prize"];
    const rows = data.map((w) => [w.id, `"${w.fullName}"`, w.score, `${w.percentage}%`, w.prize]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const togglePrizeGiven = async (sub: Submission) => {
    setUpdatingPrizeGivenId(sub.id);
    const next = !sub.prizeGiven;
    try {
      await submissionService.updatePrizeGiven(sub.id, next);
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, prizeGiven: next } : s))
      );
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Failed to update prize status.";
      alert(msg);
    } finally {
      setUpdatingPrizeGivenId(null);
    }
  };

  const handleDelete = async (submissionId: string, fullName: string) => {
    if (
      !confirm(
        `Are you sure you want to delete records for "${fullName}"?\n\nThis will delete:\n1. Their submission\n2. Their session record\n3. Their linked registration\n\nThey can play again after deletion.`
      )
    ) {
      return;
    }
    setIsDeleting(submissionId);
    try {
      await submissionService.delete(submissionId);
      await loadAllSubmissions();
      alert("Submission and linked registration records deleted successfully.");
    } catch (err: unknown) {
      console.error("Delete failed:", err);
      const msg = err instanceof Error ? err.message : "Unknown error";
      alert("Failed to delete records: " + msg);
    } finally {
      setIsDeleting(null);
    }
  };

  const handlePickWinners = async () => {
    if (winnerCount <= 0) {
      alert("Please enter a valid number of winners (at least 1).");
      return;
    }
    setIsRandomizing(true);
    try {
      const result = await raffleService.createRaffle({
        winnerCount,
        minScore: minScoreFilter,
        prizeWinnersOnly: prizeOnlyFilter,
      });
      setWinners(result.winners);
      setShowWinnersModal(true);
    } catch (err: unknown) {
      console.error(err);
      const msg = err instanceof Error ? err.message : "Raffle failed.";
      alert(msg);
    } finally {
      setIsRandomizing(false);
    }
  };

  const goToWinnersPage = () => {
    setShowWinnersModal(false);
    router.push("/admin/winners");
  };

  const prizesById = new Map(allPrizes.filter((p) => p.id).map((p) => [p.id, p]));
  const prizesByName = new Map(allPrizes.map((p) => [p.name, p]));

  const locationNameFor = (sub: Submission) =>
    sub.locationName ||
    locations.find((l) => l.id === sub.locationId)?.name ||
    sub.locationId ||
    "—";

  // --- DERIVED STATE: Filtered Submissions ---
  let displayedSubmissions = submissions;
  if (filterRealOnly) {
    displayedSubmissions = displayedSubmissions.filter((s) => {
      const display = prizeDisplayForSubmission(s, prizesById, prizesByName);
      return display.kind === "real";
    });
  }
  if (filterLocationId !== "all") {
    displayedSubmissions = displayedSubmissions.filter(
      (s) => s.locationId === filterLocationId
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
            <h1 className="text-lg font-bold text-slate-900 uppercase tracking-widest mb-4">Access Denied</h1>
             <a href="/admin/campaign" className="text-blue-900 underline hover:text-blue-700">Return to dashboard</a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans relative">
      
      {/* --- WINNERS MODAL --- */}
      {showWinnersModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowWinnersModal(false)}></div>
            <div className="bg-white w-full max-w-2xl rounded-sm shadow-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-blue-900 p-6 flex justify-between items-center shrink-0">
                    <div className="flex items-center gap-3">
                        <div className="bg-yellow-400 p-2 rounded-full">
                            <svg className="w-6 h-6 text-blue-900" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>
                        </div>
                        <div>
                            <h3 className="text-white font-black text-xl uppercase tracking-wider">Congratulations!</h3>
                            <p className="text-blue-200 text-xs font-bold uppercase tracking-widest">Randomly Selected Winners</p>
                        </div>
                    </div>
                    <button type="button" onClick={() => setShowWinnersModal(false)} className="text-blue-300 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <div className="space-y-4">
                        {winners.map((winner, idx) => (
                            <div key={winner.id} className="flex items-center gap-4 p-4 bg-slate-50 border border-slate-200 rounded-sm hover:shadow-md transition-shadow">
                                <span className="flex-shrink-0 w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 text-white font-black text-lg flex items-center justify-center rounded-full shadow-sm">
                                    {idx + 1}
                                </span>
                                <div className="flex-1">
                                    <h4 className="font-bold text-slate-900 text-lg">{winner.fullName}</h4>
                                    <div className="flex gap-4 text-xs font-bold text-slate-400 uppercase tracking-wider mt-1">
                                        <span>Score: {winner.percentage}%</span>
                                        <span>Prize: {winner.prize}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-200 text-center shrink-0 flex flex-col sm:flex-row gap-3 justify-center">
                    <button
                        type="button"
                        onClick={() =>
                          downloadWinnersCSV(winners, `steam_winners_${new Date().toISOString().split("T")[0]}.csv`)
                        }
                        className="bg-slate-200 text-slate-700 px-6 py-3 font-bold text-sm uppercase tracking-widest hover:bg-slate-300 transition-colors"
                    >
                        Export CSV
                    </button>
                    <button
                        type="button"
                        onClick={goToWinnersPage}
                        className="bg-green-600 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-green-700 transition-colors shadow-lg shadow-green-900/10 flex items-center justify-center gap-2 flex-1"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        View Winners List
                    </button>
                </div>
            </div>
        </div>
      )}

      {/* Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <img 
                src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
                alt="Steam Energy" 
                className="h-8 object-contain" 
            />
            <div className="h-6 w-px bg-slate-200 hidden sm:block"></div>
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest hidden sm:block">
                Submissions
            </h1>
          </div>
          
          <div className="flex items-center gap-4">
             <a
              href="/admin/campaign"
              className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider transition-colors"
            >
              ← Back to Dashboard
            </a>
            <button 
                onClick={() => signOutAdmin()} 
                className="text-xs font-bold text-red-600 hover:text-red-700 uppercase tracking-wider border border-red-100 bg-red-50 px-4 py-2 rounded-sm hover:bg-red-100 transition-colors"
            >
                Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        
        {/* --- REAL PRIZE KPI CARD --- */}
        {prizeInventoryCards.length > 0 && (
            <div className="bg-white border border-slate-200 shadow-sm p-6 mb-8 rounded-sm">
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="text-xl">🏆</span> Prize Inventory
                </h3>
                <PrizeInventoryCardGrid cards={prizeInventoryCards} />
            </div>
        )}

        {/* --- ACTION TOOLBAR --- */}
        <div className="flex flex-wrap gap-4 mb-8">
            <button
                onClick={() => setShowRaffle(!showRaffle)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${showRaffle 
                        ? "bg-blue-900 text-white border-blue-900 shadow-lg" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-blue-300 hover:text-blue-900"
                    }
                `}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>
                {showRaffle ? "Hide Raffle System" : "Open Raffle System"}
            </button>

            <button
                onClick={() => setShowDelete(!showDelete)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${showDelete 
                        ? "bg-red-50 text-red-600 border-red-200" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-red-200 hover:text-red-500"
                    }
                `}
            >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                {showDelete ? "Disable Deletion" : "Enable Deletion"}
            </button>
            
            {/* Filter Toggle */}
             <button
                onClick={() => setFilterRealOnly(!filterRealOnly)}
                className={`
                    px-5 py-3 font-bold text-xs uppercase tracking-widest border transition-all flex items-center gap-2
                    ${filterRealOnly 
                        ? "bg-green-100 text-green-700 border-green-200" 
                        : "bg-white text-slate-500 border-slate-200 hover:border-green-300 hover:text-green-700"
                    }
                `}
            >
                {filterRealOnly ? (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                ) : (
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                )}
                {filterRealOnly ? "Showing Winners" : "Filter Winners"}
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="location-filter" className="sr-only">
                Filter by location
              </label>
              <select
                id="location-filter"
                value={filterLocationId}
                onChange={(e) => setFilterLocationId(e.target.value)}
                className="px-4 py-3 font-bold text-xs uppercase tracking-widest border border-slate-200 bg-white text-slate-600 focus:outline-none focus:border-blue-900 min-w-[10rem]"
              >
                <option value="all">All locations</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            </div>
        </div>

        {/* --- RAFFLE / WINNER SELECTION TOOLS --- */}
        {showRaffle && (
            <div className="bg-white border border-slate-200 shadow-sm p-6 mb-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 animate-fade-in">
                <div className="flex-1">
                    <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight flex items-center gap-2">
                        <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></span>
                        Raffle System
                    </h2>
                    <p className="text-slate-500 text-xs font-medium mt-1">Select winners from the pool based on the criteria below.</p>
                </div>

                {/* Criteria Inputs */}
                <div className="flex flex-col sm:flex-row items-end gap-4 w-full lg:w-auto">
                    
                    {/* Min Score Criteria */}
                    <div className="w-full sm:w-32">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Min. Score</label>
                        <input 
                            type="number"
                            min="0"
                            value={minScoreFilter}
                            onChange={(e) => setMinScoreFilter(parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-50 border border-slate-200 px-3 py-3 text-slate-900 font-bold text-sm focus:outline-none focus:border-blue-900 transition-colors"
                        />
                    </div>

                    {/* Prize Only Checkbox */}
                    <label className="flex items-center gap-3 cursor-pointer h-[46px] px-3 bg-slate-50 border border-slate-200 rounded-sm hover:border-blue-200 transition-colors">
                        <input 
                            type="checkbox"
                            checked={prizeOnlyFilter}
                            onChange={(e) => setPrizeOnlyFilter(e.target.checked)}
                            className="w-4 h-4 text-blue-900 rounded focus:ring-blue-900 border-gray-300"
                        />
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Winners Only</span>
                    </label>

                    {/* Winner Count */}
                    <div className="w-full sm:w-32">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Winner Count</label>
                        <input 
                            type="number"
                            min="1"
                            max={submissions.length}
                            value={winnerCount}
                            onChange={(e) => setWinnerCount(parseInt(e.target.value) || 0)}
                            className="w-full bg-slate-50 border border-slate-200 px-3 py-3 text-slate-900 font-bold text-sm focus:outline-none focus:border-blue-900 transition-colors"
                        />
                    </div>

                    <button 
                        onClick={handlePickWinners}
                        disabled={isRandomizing || submissions.length === 0}
                        className={`
                            h-[46px] px-6 bg-blue-900 text-white font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center gap-2 whitespace-nowrap
                            ${isRandomizing ? "opacity-75 cursor-wait" : ""}
                            ${submissions.length === 0 ? "opacity-50 cursor-not-allowed bg-slate-400 shadow-none" : ""}
                        `}
                    >
                        {isRandomizing ? (
                            <>
                                <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                Selecting...
                            </>
                        ) : (
                            "Pick Winners"
                        )}
                    </button>
                </div>
            </div>
        )}

        {/* --- STATS HEADER --- */}
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-black text-slate-900 uppercase tracking-tight">Player Records</h2>
                <div className="bg-white px-4 py-2 border border-slate-200 shadow-sm text-xs font-bold text-slate-500 uppercase tracking-widest hidden md:block">
                    Total: <span className="text-blue-900 text-sm ml-1">{displayedSubmissions.length}</span> / {submissions.length}
                </div>
                <span className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-bold text-green-700 uppercase tracking-widest">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" aria-hidden />
                  Live
                </span>
            </div>
            
            <button 
                onClick={() => downloadCSV(displayedSubmissions, `steam_challenge_submissions_${new Date().toISOString().split('T')[0]}.csv`)}
                className="group flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-widest hover:border-green-500 hover:text-green-600 transition-all shadow-sm hover:shadow-md"
            >
                <svg className="w-4 h-4 text-slate-400 group-hover:text-green-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Export CSV
            </button>
        </div>

        {displayedSubmissions.length === 0 ? (
          <div className="text-center py-20 bg-white border border-slate-200 border-dashed rounded-sm">
            <p className="text-slate-400 font-medium uppercase tracking-widest text-sm">
                {submissions.length === 0 ? "No submissions recorded yet" : "No submissions match your filter"}
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 shadow-sm rounded-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest w-10"></th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Row</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Player Name</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Score</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Prize Won</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Given</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Geo Status</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Location</th>
                        <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Timestamp</th>
                        {showDelete && (
                            <th className="px-6 py-4 text-[10px] font-bold text-red-500 uppercase tracking-widest text-right">Delete</th>
                        )}
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {displayedSubmissions.map((sub, index) => {
                      const answersExpanded = expandedAnswerIds.has(sub.id);
                      const formattedAnswers = formatSubmissionAnswers(questions, sub.answers);
                      const colSpan = showDelete ? 10 : 9;
                      return (
                      <Fragment key={sub.id}>
                    <tr
                        className={`transition-colors group ${
                          sub.prizeGiven ? "bg-green-50/30" : "hover:bg-blue-50/50"
                        }`}
                    >
                        <td className="px-3 py-4 text-center">
                            <button
                              type="button"
                              onClick={() => toggleAnswersExpanded(sub.id)}
                              className="p-1 text-slate-400 hover:text-blue-900 transition-colors"
                              aria-expanded={answersExpanded}
                              aria-label={
                                answersExpanded
                                  ? "Hide quiz answers"
                                  : "Show quiz answers"
                              }
                              title="Quiz answers"
                            >
                              <svg
                                className={`w-4 h-4 transition-transform ${answersExpanded ? "rotate-90" : ""}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M9 5l7 7-7 7"
                                />
                              </svg>
                            </button>
                        </td>
                        <td className="px-6 py-4">
                            <span className="text-xs font-bold text-slate-400 font-mono">
                                #{index + 1}
                            </span>
                        </td>
                        <td className="px-6 py-4">
                            <span className="font-bold text-slate-900 text-sm">{sub.fullName}</span>
                        </td>
                        <td className="px-6 py-4 text-center">
                            <div className="flex flex-col items-center">
                                <span className="font-black text-blue-900 text-lg leading-none">{sub.score}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{sub.percentage || 0}%</span>
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            {(() => {
                              const prize = prizeDisplayForSubmission(
                                sub,
                                prizesById,
                                prizesByName
                              );
                              const badgeClass =
                                prize.kind === "real"
                                  ? "bg-green-100 text-green-800 border-green-200"
                                  : prize.kind === "consolation"
                                    ? "bg-amber-50 text-amber-900 border-amber-200"
                                    : prize.kind === "pending"
                                      ? "bg-blue-50 text-blue-800 border-blue-200"
                                      : prize.kind === "none"
                                        ? "bg-slate-100 text-slate-500 border-slate-200"
                                        : "bg-slate-100 text-slate-600 border-slate-200";
                              const typeLabel =
                                prize.kind === "real"
                                  ? "Real"
                                  : prize.kind === "consolation"
                                    ? "Consolation"
                                    : prize.kind === "pending"
                                      ? "Pending"
                                      : prize.kind === "none"
                                        ? "No prize"
                                        : null;
                              return (
                                <div className="flex flex-col gap-1 items-start">
                                  <span
                                    className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${badgeClass}`}
                                    title={sub.prize}
                                  >
                                    {prize.label}
                                    {prize.kind === "real" && " 🏆"}
                                  </span>
                                  {typeLabel && (
                                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                                      {typeLabel}
                                    </span>
                                  )}
                                </div>
                              );
                            })()}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {submissionHasFulfillablePrize(sub, prizesById, prizesByName) ? (
                            <button
                              type="button"
                              disabled={updatingPrizeGivenId === sub.id}
                              onClick={() => togglePrizeGiven(sub)}
                              className={`
                                relative w-6 h-6 border-2 rounded transition-all flex items-center justify-center mx-auto
                                ${updatingPrizeGivenId === sub.id ? "opacity-50 cursor-wait" : "cursor-pointer"}
                                ${
                                  sub.prizeGiven
                                    ? "bg-green-500 border-green-500"
                                    : "bg-white border-slate-300 hover:border-green-400"
                                }
                              `}
                              aria-label={
                                sub.prizeGiven
                                  ? "Mark prize not given"
                                  : "Mark prize as given"
                              }
                            >
                              {updatingPrizeGivenId === sub.id ? (
                                <svg
                                  className="animate-spin w-3 h-3 text-white"
                                  viewBox="0 0 24 24"
                                >
                                  <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    fill="none"
                                  />
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  />
                                </svg>
                              ) : sub.prizeGiven ? (
                                <svg
                                  className="w-4 h-4 text-white"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              ) : null}
                            </button>
                          ) : (
                            <span className="text-slate-300 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                            <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                {sub.geoStatus || "unknown"}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-700">
                            <span className="font-medium">{locationNameFor(sub)}</span>
                            {sub.locationId && sub.locationName && (
                              <span className="block text-[10px] font-mono text-slate-400 mt-0.5">
                                {sub.locationId}
                              </span>
                            )}
                        </td>
                        <td className="px-6 py-4 text-right">
                            <div className="flex flex-col items-end">
                                <span className="text-xs font-bold text-slate-700">
                                    {formatSubmitted(sub).d}
                                </span>
                                <span className="text-[10px] font-medium text-slate-400">
                                    {formatSubmitted(sub).t}
                                </span>
                            </div>
                        </td>
                        {showDelete && (
                            <td className="px-6 py-4 text-right">
                                <button
                                    onClick={() => handleDelete(sub.id, sub.fullName)}
                                    disabled={isDeleting === sub.id}
                                    className={`
                                        text-slate-300 hover:text-red-600 transition-colors
                                        ${isDeleting === sub.id ? "animate-pulse cursor-wait text-red-400" : ""}
                                    `}
                                    title="Delete Record"
                                >
                                    {isDeleting === sub.id ? (
                                        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                    )}
                                </button>
                            </td>
                        )}
                    </tr>
                    {answersExpanded && (
                      <tr className="bg-slate-50/80">
                        <td colSpan={colSpan} className="px-8 py-4">
                          {formattedAnswers.length === 0 ? (
                            <p className="text-xs text-slate-400 font-medium">
                              No quiz answers recorded for this submission.
                            </p>
                          ) : (
                            <ol className="space-y-3 list-none">
                              {formattedAnswers.map((row) => (
                                <li key={row.questionIndex} className="text-sm">
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">
                                    Q{row.questionIndex + 1}
                                  </p>
                                  <p className="font-semibold text-slate-800">{row.questionText}</p>
                                  <p className="text-slate-600 mt-0.5">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-2">
                                      Answer
                                    </span>
                                    {row.answerLabel}
                                  </p>
                                </li>
                              ))}
                            </ol>
                          )}
                        </td>
                      </tr>
                    )}
                      </Fragment>
                      );
                    })}
                </tbody>
                </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
