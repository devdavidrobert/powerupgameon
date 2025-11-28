"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  where,
  getDocs,
} from "firebase/firestore";
import { db } from "@/infrastructure/firebase/firebase";
import type { Question } from "@/domain/entities/question";

// Components
import StepperHeader from "@/components/home/StepperHeader";
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";

const toProperCase = (str: string) =>
  str.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export default function Home() {
  const router = useRouter();

  // State
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [stage, setStage] = useState<"name" | "quiz">("name");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [ip, setIp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 1. Fetch IP
  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((r) => r.json())
      .then((d) => setIp(d.ip))
      .catch(() => setIp("unknown"));
  }, []);

  // 2. Subscribe to Questions
  useEffect(() => {
    const q = query(collection(db, "questions"), orderBy("order"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(
        (d) => ({ id: d.id, ...d.data() } as Question)
      );
      setQuestions(list);
      setAnswers(new Array(list.length).fill(-1));
    });
    return unsub;
  }, []);

  // 3. Start Logic with Validation
  const startQuiz = async () => {
    if (!firstName.trim() || !lastName.trim())
      return alert("Please enter your full name.");
    if (!ip) return;

    setIsLoading(true);
    const fullName = `${toProperCase(firstName)} ${toProperCase(lastName)}`;

    try {
      const snap = await getDocs(
        query(
          collection(db, "submissions"),
          where("ip", "==", ip),
          where("fullName", "==", fullName)
        )
      );

      if (!snap.empty) {
        setIsLoading(false);
        alert("You have already played! Each person can only play once.");
        return;
      }

      setFirstName(toProperCase(firstName));
      setLastName(toProperCase(lastName));
      setStage("quiz");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Error starting quiz:", error);
      alert("Connection error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Submit Logic
  const goToSpin = () => {
    if (answers.includes(-1)) {
      const firstUnanswered = answers.indexOf(-1);
      const element = document.getElementById(`q-${firstUnanswered}`);
      if (element) {
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return alert("Please complete all steps before proceeding!");
    }

    const score = answers.filter(
      (a, i) => a === questions[i]?.correctIndex
    ).length;

    const percentage = Math.round((score / questions.length) * 100);
    if (percentage < 75) {
      alert(`Score: ${percentage}%. You need 75% to unlock the Reward Stage.`);
      return;
    }

    const queryString = `?name=${encodeURIComponent(
      `${firstName} ${lastName}`
    )}&score=${score}&total=${questions.length}&answers=${answers.join(
      ","
    )}&ip=${ip || "unknown"}`.replace(/\s+/g, "");

    router.push(`/spin${queryString}`);
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 selection:bg-blue-200 selection:text-blue-900">
      {/* Abstract Background Shapes */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60 mix-blend-multiply animate-float" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60 mix-blend-multiply" style={{ animationDuration: '8s' }} />
      </div>

      {/* Main Content */}
      <div className="relative z-10 pb-12 flex flex-col min-h-screen">
        {/* 1. Stepper Header */}
        <StepperHeader stage={stage} questions={questions} answers={answers} />

        <main className="flex-1 flex flex-col justify-center w-full max-w-5xl mx-auto px-4 sm:px-6">
          {/* 2. Identity Stage */}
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

          {/* 3. Quiz Stage */}
          {stage === "quiz" && (
            <QuizBoard
              questions={questions}
              answers={answers}
              setAnswers={setAnswers}
              goToSpin={goToSpin}
            />
          )}
        </main>
        
        {/* Logo Footer */}
        <footer className="py-6 text-center opacity-90 hover:opacity-100 transition-opacity">
            <img 
                src="https://kenafricbev.com/assets/images/KENAFRIC%20BLACK%20LOGO.png" 
                alt="Kenafric Beverages" 
                className="h-8 md:h-10 object-contain mx-auto" 
            />
        </footer>
      </div>
    </div>
  );
}