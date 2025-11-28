"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

// Import Components
import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import SocialSideBar from "@/components/SocialMediaSidebar";

import type { Question } from "@/domain/entities/question";

// --- INLINE FIREBASE INIT ---
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
// ---------------------------

export default function Home() {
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
    if (!firstName.trim() || !lastName.trim() || !ip) return;
  
    setIsLoading(true);
    try {
      // Save registration to prevent duplicates
      await addDoc(collection(db, "registrations"), {
        fullName: `${firstName.trim()} ${lastName.trim()}`.toUpperCase(),
        ip: ip,
        registeredAt: serverTimestamp(),
      });
  
      // Proceed to quiz
      setStage("quiz");
    } catch (err: any) {
      if (err.code === "permission-denied") {
        alert("You have already registered! One entry per person.");
      } else {
        console.error(err);
        alert("Error starting quiz. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Submit Logic
  const goToSpin = () => {
    if (answers.includes(-1)) {
      const firstUnanswered = answers.indexOf(-1);
      // Removed element scroll attempt since we are moving logic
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

    // Use standard navigation since Next Router is mocked/missing in this env
    window.location.href = `/spin${queryString}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 selection:bg-blue-200 selection:text-blue-900">
      
      {/* Social Floating Buttons */}
      <SocialSideBar />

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