"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import { KenafricLogo } from "@/components/KenafricLogo";
import { normalizeBrandLogos, resolveDisplayBrandLogos, type BrandLogo } from "@/features/branding/domain/brandLogo";
import { warmPlayerGeolocation } from "@/features/locations/application/requestPlayerGeolocation";
import { campaignRequiresGeolocation } from "@/features/locations/domain/geofenceRequirement";
import PlayerExitButton from "@/features/playerOutcome/presentation/PlayerExitButton";
import TrackedPopup from "@/features/popupAnalytics/presentation/TrackedPopup";
import {
  normalizePlayerOutcomeCopy,
  resolveExitButtonLabel,
  resolvePlayerOutcomeCopy,
  type ResolvedPlayerOutcomeCopy,
} from "@/features/playerOutcome/domain/playerOutcomeCopy";
import {
  markChallengeCompleted,
  shouldBlockChallengeReplay,
  hasPendingSpin,
} from "../domain/challengeCompletion";
import {
  loadChallengeProgress,
  saveChallengeProgress,
  shouldPersistChallengeProgress,
  shouldResumeQuiz,
} from "../domain/challengeProgress";
import ChallengeGate, { useChallengeApiError } from "./ChallengeGate";
import ChallengeStatusScreen from "./ChallengeStatusScreen";
import CampaignLoadingSplash from "@/features/campaignAssets/presentation/CampaignLoadingSplash";
import ChallengeSubmissionProgress from "./ChallengeSubmissionProgress";
import { createEmptyAnswers, allRequiredQuestionsAnswered } from "@/features/questions/domain/answers";
import { useQuestions } from "@/hooks/useQuestions";
import type { QuestionAnswerValue } from "@/types/question";
import { useRegistration } from "@/services/registrationService";
import { submissionService } from "@/services/submissionService";
import { settingsService } from "@/services/settingsService";
import { getSessionId, clearSession } from "@/lib/session";
import { ApiError } from "@/lib/apiClient";
import {
  DEFAULT_REGISTRATION_FORM_HEADER,
  registrationFormHeaderForSave,
  resolveRegistrationFormHeader,
} from "@/features/registration/domain/registrationForm";

type ChallengeHomeProps = {
  campaignSlug: string;
};

export default function ChallengeHome({ campaignSlug }: ChallengeHomeProps) {
  return (
    <ChallengeGate campaignSlug={campaignSlug}>
      <ChallengePlay campaignSlug={campaignSlug} />
    </ChallengeGate>
  );
}

function ChallengePlay({ campaignSlug }: ChallengeHomeProps) {
  const router = useRouter();
  const reportChallengeApiError = useChallengeApiError();
  const { questions, loading: loadingQuestions } = useQuestions(campaignSlug);
  const [stage, setStage] = useState<"name" | "quiz">("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [answers, setAnswers] = useState<Array<QuestionAnswerValue | null>>([]);
  const [requiresGeolocation, setRequiresGeolocation] = useState(false);
  const { registerAndStart, isLoading: isRegistering } = useRegistration(requiresGeolocation);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showLostModal, setShowLostModal] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [spinPassPercent, setSpinPassPercent] = useState(100);
  const [requiredSpinPercent, setRequiredSpinPercent] = useState(100);
  const [brandLogos, setBrandLogos] = useState<BrandLogo[]>(() => resolveDisplayBrandLogos([]));
  const [playerOutcomeCopy, setPlayerOutcomeCopy] = useState<ResolvedPlayerOutcomeCopy>(() =>
    resolvePlayerOutcomeCopy(null)
  );
  const [registrationFormHeader, setRegistrationFormHeader] = useState(
    DEFAULT_REGISTRATION_FORM_HEADER
  );
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [completionChecked, setCompletionChecked] = useState(false);
  const [redirectingToSpin, setRedirectingToSpin] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [progressRestored, setProgressRestored] = useState(false);
  const answersHydratedRef = useRef(false);

  const persistProgress = useCallback(
    (overrides: Partial<{
      stage: "name" | "quiz";
      firstName: string;
      lastName: string;
      answers: Array<QuestionAnswerValue | null>;
      questionIndex: number;
      registered: boolean;
    }> = {}) => {
      saveChallengeProgress({
        campaignSlug,
        stage: overrides.stage ?? stage,
        firstName: overrides.firstName ?? firstName,
        lastName: overrides.lastName ?? lastName,
        answers: overrides.answers ?? answers,
        questionIndex: overrides.questionIndex ?? questionIndex,
        registered: overrides.registered ?? stage === "quiz",
      });
    },
    [campaignSlug, stage, firstName, lastName, answers, questionIndex]
  );

  useEffect(() => {
    if (hasPendingSpin()) {
      setRedirectingToSpin(true);
      setCompletionChecked(true);
      router.replace("/spin");
      return;
    }

    setAlreadyCompleted(shouldBlockChallengeReplay());
    setCompletionChecked(true);

    const saved = loadChallengeProgress(campaignSlug);
    if (saved?.firstName) setFirstName(saved.firstName);
    if (saved?.lastName) setLastName(saved.lastName);
    if (shouldResumeQuiz(saved)) {
      setStage("quiz");
    }
    if (typeof saved?.questionIndex === "number") {
      setQuestionIndex(saved.questionIndex);
    }
    setProgressRestored(true);
  }, [campaignSlug, router]);

  useEffect(() => {
    void settingsService.getPublic(campaignSlug).then((s) => {
      setSpinPassPercent(s.spinPassPercent ?? 100);
      setBrandLogos(resolveDisplayBrandLogos(normalizeBrandLogos(s.brandLogos)));
      setPlayerOutcomeCopy(resolvePlayerOutcomeCopy(normalizePlayerOutcomeCopy(s.playerOutcomeCopy)));
      setRegistrationFormHeader(resolveRegistrationFormHeader(s.registrationFormHeader));
      setRequiresGeolocation(campaignRequiresGeolocation(s.hasGeofenceLocations));
    });
  }, [campaignSlug]);

  useEffect(() => {
    if (requiresGeolocation && stage === "name") {
      warmPlayerGeolocation();
    }
  }, [requiresGeolocation, stage]);

  useEffect(() => {
    if (!progressRestored || questions.length === 0 || answersHydratedRef.current) return;

    const saved = loadChallengeProgress(campaignSlug);
    if (saved?.answers?.length === questions.length) {
      setAnswers(saved.answers);
    } else {
      setAnswers(createEmptyAnswers(questions.length));
    }

    if (typeof saved?.questionIndex === "number") {
      setQuestionIndex(Math.min(saved.questionIndex, questions.length - 1));
    }

    answersHydratedRef.current = true;
  }, [questions, campaignSlug, progressRestored]);

  useEffect(() => {
    if (!progressRestored || hasPendingSpin() || shouldBlockChallengeReplay()) return;
    if (!shouldPersistChallengeProgress(stage, questions.length, answers.length)) return;
    persistProgress();
  }, [progressRestored, persistProgress, stage, questions.length, answers.length]);

  if (redirectingToSpin) {
    return (
      <ChallengeSubmissionProgress message="Taking you to the wheel..." />
    );
  }

  if (!completionChecked || loadingQuestions || !progressRestored) {
    return <CampaignLoadingSplash variant="challenge" />;
  }

  if (alreadyCompleted && !showLostModal && !redirectingToSpin) {
    return <ChallengeStatusScreen status="already_completed" campaignSlug={campaignSlug} />;
  }

  const startQuiz = async () => {
    const success = await registerAndStart(firstName, lastName);
    if (success) {
      setStage("quiz");
      persistProgress({ stage: "quiz", registered: true });
    }
  };

  const goToSpin = async () => {
    if (isSubmitting) return;

    if (!allRequiredQuestionsAnswered(questions, answers)) {
      alert("Please answer every required question before finishing.");
      return;
    }

    const sessionId = getSessionId();
    if (!sessionId) {
      alert("Session expired. Please refresh the page.");
      return;
    }

    setIsSubmitting(true);
    let navigatingToSpin = false;
    try {
      const sub = await submissionService.create({
        answers: answers.map((answer) => answer ?? null),
      });

      const requiredPercent = sub.spinPassPercent ?? spinPassPercent;
      setRequiredSpinPercent(requiredPercent);
      setFinalScore(sub.percentage);
      markChallengeCompleted();

      if (!sub.spinToken) {
        setAlreadyCompleted(true);
        clearSession();
        setShowLostModal(true);
      } else {
        sessionStorage.setItem("steam_spin_token", sub.spinToken);
        sessionStorage.setItem(
          "steam_spin_display",
          JSON.stringify({
            name: sub.fullName,
            score: sub.score,
            total: sub.total,
          })
        );
        navigatingToSpin = true;
        setRedirectingToSpin(true);
        // Keep steam_session_id until the spin finishes — wheel-prizes looks up registration by it.
        router.push("/spin");
      }
    } catch (err) {
      if (reportChallengeApiError(err)) {
        return;
      }
      if (err instanceof ApiError && err.code === "RATE_LIMITED") {
        alert(err.message || "Too many submissions. Please wait and try again.");
        return;
      }
      alert("Submission failed. Please check your connection.");
    } finally {
      if (!navigatingToSpin) {
        setIsSubmitting(false);
      }
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50">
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
              brandLogos={brandLogos}
              locationRequired={requiresGeolocation}
              headerTitle={registrationFormHeader}
            />
          )}
          {stage === "quiz" && (
            <QuizBoard
              questions={questions}
              answers={answers}
              setAnswers={(next) => {
                setAnswers(next);
                persistProgress({ answers: next });
              }}
              goToSpin={goToSpin}
              brandLogos={brandLogos}
              initialQuestionIndex={questionIndex}
              onQuestionIndexChange={(index) => {
                setQuestionIndex(index);
                persistProgress({ questionIndex: index });
              }}
            />
          )}
        </main>

        <footer className="py-6 text-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
            Powered by
          </p>
          <KenafricLogo className="h-10 w-auto mx-auto" />
        </footer>
      </div>

      {isSubmitting && (
        <ChallengeSubmissionProgress message="Submitting Results..." />
      )}

      {showLostModal && (
        <TrackedPopup campaignSlug={campaignSlug} popupType="below_threshold">
          {(trackClick) => (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300">
              <div className="w-full max-w-sm mx-4 bg-white rounded-3xl p-8 text-center shadow-2xl scale-100 animate-in zoom-in-95">
                <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner">
                  👋
                </div>
                <h2 className="text-2xl font-black text-slate-900 mb-2">
                  {playerOutcomeCopy.belowThresholdTitle}
                </h2>
                <p className="text-slate-500 font-medium mb-6">
                  You scored <span className="text-blue-900 font-bold">{finalScore}%</span> on graded
                  questions. You need <span className="text-blue-900 font-bold">{requiredSpinPercent}%</span>{" "}
                  to spin the wheel.
                </p>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 mb-8">
                  <p className="text-lg font-bold text-slate-800">
                    {playerOutcomeCopy.belowThresholdMessage}
                  </p>
                </div>

                <PlayerExitButton
                  label={resolveExitButtonLabel(playerOutcomeCopy, "Close")}
                  url={playerOutcomeCopy.exitButtonUrl || undefined}
                  onFallbackClick={() => setShowLostModal(false)}
                  onTrackClick={trackClick}
                />
              </div>
            </div>
          )}
        </TrackedPopup>
      )}
    </div>
  );
}
