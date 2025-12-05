"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import { useQuestions } from "@/hooks/useQuestions";
import { useRegistration } from "@/services/registrationService";
import { getPersistedFingerprint } from "@/lib/fingerprint";

export default function Home() {
  const router = useRouter();
  const { questions } = useQuestions();
  const [stage, setStage] = useState<"name" | "quiz">("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const { registerAndStart, isLoading, ip } = useRegistration();

  // Initialize fingerprint once
  useEffect(() => {
    if (!localStorage.getItem("steam_fingerprint")) {
      const fp = getPersistedFingerprint();
      if (fp) localStorage.setItem("steam_fingerprint", fp);
    }
  }, []);

  useEffect(() => {
    if (questions.length > 0) {
      setAnswers(new Array(questions.length).fill(-1));
    }
  }, [questions]);

  const startQuiz = async () => {
    const fingerprint = getPersistedFingerprint();
    if (!fingerprint) {
      alert("Unable to verify device identity. Please refresh the page.");
      return;
    }

    const success = await registerAndStart(firstName, lastName, fingerprint);
    if (success) setStage("quiz");
  };

  const goToSpin = () => {
    const score = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
    const percentage = Math.round((score / questions.length) * 100);

    if (percentage < 75) {
      alert(`Score: ${percentage}%. You need 75% to unlock the spin.`);
      return;
    }

    const fingerprint = getPersistedFingerprint();
    const fullName = `${firstName} ${lastName}`.trim();

    router.push(
      `/spin?name=${encodeURIComponent(fullName)}&score=${score}&total=${questions.length}&fingerprint=${fingerprint}`
    );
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
              isLoading={isLoading}
              ip={ip}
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
          <img
            src="https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png"
            alt="Kenafric"
            className="h-10 mx-auto"
          />
        </footer>
      </div>
    </div>
  );
}