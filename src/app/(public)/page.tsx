// src/app/(public)/page.tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import { useQuestions } from "@/hooks/useQuestions";
import { useRegistration } from "@/services/registrationService";
import { getSessionId } from "@/lib/session";
// 1. Import Auth functions
import { signInAnonymously } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function Home() {
  const router = useRouter();
  const { questions, loading: loadingQuestions } = useQuestions();
  const [stage, setStage] = useState<"name" | "quiz">("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [answers, setAnswers] = useState<number[]>([]);
  const { registerAndStart, isLoading } = useRegistration();

  // 2. Add this Effect to sign in the user immediately
  useEffect(() => {
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (error) {
        console.error("Auth failed:", error);
      }
    };
    initAuth();
  }, []);

  useEffect(() => {
    if (questions.length > 0) {
      setAnswers(new Array(questions.length).fill(-1));
    }
  }, [questions]);

  // ... rest of your code ...
  
  const startQuiz = async () => {
    const success = await registerAndStart(firstName, lastName);
    if (success) setStage("quiz");
  };

  const goToSpin = () => {
    // ... existing logic ...
    const score = answers.reduce((sum, ans, i) => 
      ans === questions[i]?.correctIndex ? sum + 1 : sum, 0
    );
    const percentage = Math.round((score / questions.length) * 100);

    if (percentage < 100) {
      alert(`You scored ${percentage}%. You need at least 100% to spin the wheel!`);
      return;
    }

    const sessionId = getSessionId();
    if (!sessionId) {
      alert("Session expired. Please refresh the page.");
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    router.push(
      `/spin?name=${encodeURIComponent(fullName)}` +
      `&score=${score}` +
      `&total=${questions.length}` +
      `&sessionId=${sessionId}` +
      `&answers=${answers.join(",")}`
    );
  };

  if (loadingQuestions) {
    // ... existing loading UI ...
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-12 w-12 border-4 border-blue-900 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-bold uppercase tracking-widest">Loading Challenge...</p>
        </div>
      </div>
    );
  }

  return (
     // ... existing JSX ...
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
           <img src="https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png" alt="Kenafric" className="h-10 mx-auto" />
         </footer>
       </div>
     </div>
  );
}