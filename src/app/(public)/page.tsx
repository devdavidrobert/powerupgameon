"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import { useQuestions } from "@/hooks/useQuestions";
import { useRegistration } from "@/services/registrationService";
import { submissionService } from "@/services/submissionService";
import { ApiError } from "@/lib/apiClient";
import { getSessionId } from "@/lib/session";
import { settingsService } from "@/services/settingsService";

export default function Home() {
  const router = useRouter();
  const { questions, loading: loadingQuestions } = useQuestions();
  const [stage, setStage] = useState<"name" | "quiz">("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const { registerAndStart, isLoading: isRegistering } = useRegistration();

  // Submission States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  // --- TIME LOGIC (API + coarse clock; avoids Firestore client + 1s global tick) ---
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [loadingSettings, setLoadingSettings] = useState(true);

  const refreshSettings = useCallback(async () => {
    // Safety timeout: if the API takes longer than 10 s (e.g. Render cold-start),
    // unblock the UI rather than leaving users on the loading screen forever.
    const safetyTimer = setTimeout(() => {
      setLoadingSettings(false);
    }, 10_000);

    try {
      const s = await settingsService.get();
      setStartTime(s.challengeStartTime ? new Date(s.challengeStartTime) : null);
      setEndTime(s.challengeEndTime ? new Date(s.challengeEndTime) : null);
    } catch (e) {
      console.error("Settings fetch failed:", e);
      // Do NOT re-throw — we still want to clear loadingSettings below.
    } finally {
      clearTimeout(safetyTimer);
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    // Initial load must always run; skipping when the tab is hidden strands the UI on
    // "Loading Challenge..." forever because loadingSettings never clears.
    void refreshSettings();

    const tick = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      void refreshSettings();
    };
    const poll = setInterval(tick, 120_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refreshSettings]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 5000);
    return () => clearInterval(t);
  }, []);

  // 2. Initialize Answers
  useEffect(() => {
    if (questions.length > 0) {
      setAnswers(new Array(questions.length).fill(-1));
    }
  }, [questions]);

  const startQuiz = async () => {
    const success = await registerAndStart(firstName, lastName);
    if (success) setStage("quiz");
  };

  const goToSpin = async () => {
    if (isSubmitting) return;

    if (answers.some((a) => a < 0)) {
      alert("Please answer every question before finishing.");
      return;
    }

    const sessionId = getSessionId();
    if (!sessionId) {
      alert("Session expired. Please refresh the page.");
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    setIsSubmitting(true);
    try {
      const sub = await submissionService.create({
        fullName: fullName.toUpperCase(),
        normalizedName: fullName.trim().toLowerCase().replace(/\s+/g, " "),
        answers,
      });

      setFinalScore(sub.percentage);

      if (sub.percentage < 100) {
        setShowLostModal(true);
      } else {
        if (!sub.spinToken) {
          alert("Could not start the wheel. Please try submitting again or contact support.");
          return;
        }
        sessionStorage.setItem("steam_spin_token", sub.spinToken);
        sessionStorage.setItem(
          "steam_spin_display",
          JSON.stringify({
            name: fullName,
            score: sub.score,
            total: sub.total,
          })
        );
        router.push("/spin");
      }
    } catch (err) {
      if (err instanceof ApiError && (err.code === "CHALLENGE_NOT_STARTED" || err.code === "CHALLENGE_ENDED")) {
        alert(err.message);
      } else {
        alert("Submission failed. Please check your connection.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingQuestions || loadingSettings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-bold uppercase tracking-widest">Loading Challenge...</p>
        </div>
      </div>
    );
  }

  // --- 1. CLOSED STATE (Time has passed) ---
  if (endTime && now > endTime) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 flex items-center justify-center p-4">
        {/* Background Blobs */}
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60" />
          <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60" />
        </div>

        <div className="relative z-10 w-full max-w-lg bg-white/80 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-10 text-center animate-fade-in">
          <Image
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
            alt="Steam Energy"
            width={768}
            height={332}
            className="h-20 w-auto object-contain mx-auto mb-8 grayscale opacity-70"
          />

          <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Challenge Closed
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">
            The Steam Energy Challenge has ended.
          </p>

          <div className="bg-slate-100 text-slate-600 rounded-xl p-6 mb-8 border border-slate-200">
            <p className="font-bold text-sm mb-2">Thank you for participating!</p>
            <p className="text-xs leading-relaxed">
              Winners tuone uko nyuma ya tent. Follow our social media pages for updates from the team.
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs font-bold text-red-400 uppercase tracking-wider">
            <span className="w-2 h-2 bg-red-400 rounded-full"></span>
            Submission Period Ended
          </div>
        </div>
      </div>
    );
  }

  // --- 2. COMING SOON STATE (Time hasn't started) ---
  if (startTime && now < startTime) {
    return (
      <div className="min-h-screen relative overflow-hidden bg-slate-50 flex items-center justify-center p-4">
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60" />
          <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60" />
        </div>

        <div className="relative z-10 w-full max-w-lg bg-white/80 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-10 text-center animate-fade-in">
          <Image
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
            alt="Steam Energy"
            width={768}
            height={332}
            className="h-20 w-auto object-contain mx-auto mb-8"
          />

          <h1 className="text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
            Coming Soon
          </h1>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs mb-8">
            The challenge will be starting soon.
          </p>

          <div className="bg-slate-900 text-white rounded-xl p-6 mb-8 shadow-lg shadow-blue-900/20">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Be Ready At:</p>
            <p className="text-xl md:text-2xl font-bold text-yellow-400">
              {startTime.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}
            </p>
            <p className="text-3xl md:text-4xl font-black mt-2">
              {startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
            System Standby
          </div>
        </div>
      </div>
    );
  }

  // --- 3. ACTIVE GAME STATE ---
  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50">

      {/* Background Blobs */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60" />
      </div>

      <div className="relative z-10 pb-12 flex flex-col min-h-screen">
        <StepperHeader stage={stage} questions={questions} answers={answers} />

        <main className="flex-1 flex flex-col justify-center w-full max-w-5xl mx-auto px-4 sm:px-6">
          {stage === "name" && (
            <IdentityForm
              firstName={firstName}
              setFirstName={setFirstName}
              lastName={lastName}
              setLastName={setLastName}
              startQuiz={startQuiz}
              isLoading={isRegistering}
            />
          )}
          {stage === "quiz" && (
            <QuizBoard
              questions={questions}
              answers={answers}
              setAnswers={setAnswers}
              goToSpin={goToSpin}
            />
          )}
        </main>

        <footer className="py-6 text-center">
          <Image
            src="https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png"
            alt="Kenafric"
            width={200}
            height={80}
            className="h-10 w-auto mx-auto"
          />
        </footer>
      </div>

      {/* --- SUBMITTING OVERLAY --- */}
      {isSubmitting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white p-6 rounded-lg shadow-xl flex flex-col items-center gap-4">
            <div className="h-10 w-10 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
            <p className="font-bold text-slate-700">Submitting Results...</p>
          </div>
        </div>
      )}

      {/* --- LOST MODAL (Less than 100%) --- */}
      {showLostModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-sm mx-4 bg-white rounded-3xl p-8 text-center shadow-2xl scale-100 animate-in zoom-in-95">
            <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner">
              👋
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">Game Over</h2>
            <p className="text-slate-500 font-medium mb-6">
              You scored <span className="text-blue-900 font-bold">{finalScore}%</span>.
              You need 100% to spin the wheel.
            </p>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-8">
              <p className="text-lg font-bold text-slate-800">
                Thank you for your participation. Happy Holidays!
              </p>
            </div>

            <button
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-slate-900 text-white font-bold uppercase tracking-widest rounded-xl hover:bg-slate-800 transition-colors shadow-lg"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}