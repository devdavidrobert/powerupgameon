// src/app/page.tsx
"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
  where,
  getDocs,
} from "firebase/firestore";
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

import IdentityForm from "@/components/home/IdentityForm";
import QuizBoard from "@/components/home/QuizBoard";
import StepperHeader from "@/components/home/StepperHeader";
import SocialSideBar from "@/components/SocialMediaSidebar";

import type { Question } from "@/domain/entities/question";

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

export default function Home() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [stage, setStage] = useState<"name" | "quiz">("name");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [ip, setIp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Generate or retrieve session token
  const getSessionToken = () => {
    if (typeof window === "undefined") return null;
    let token = localStorage.getItem("steam_session_token");
    if (!token) {
      token = crypto.randomUUID();
      localStorage.setItem("steam_session_token", token);
    }
    return token;
  };

  const sessionToken = getSessionToken();

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((r) => r.json())
      .then((d) => setIp(d.ip))
      .catch(() => setIp("unknown"));
  }, []);

  useEffect(() => {
    const q = query(collection(db, "questions"), orderBy("order"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Question));
      setQuestions(list);
      setAnswers(new Array(list.length).fill(-1));
    });
    return unsub;
  }, []);

  const startQuiz = async () => {
    if (!firstName.trim() || !lastName.trim() || !sessionToken) return;

    setIsLoading(true);
    try {
      const fullName = `${firstName.trim()} ${lastName.trim()}`.toUpperCase();

      // Check if already registered with this session token
      const regCheck = await getDocs(
        query(
          collection(db, "registrations"),
          where("sessionToken", "==", sessionToken)
        )
      );

      if (!regCheck.empty) {
        alert("You have already started the challenge!");
        setIsLoading(false);
        return;
      }

      await addDoc(collection(db, "registrations"), {
        fullName,
        ip: ip || "unknown",
        sessionToken,
        registeredAt: serverTimestamp(),
      });

      setStage("quiz");
    } catch (err: any) {
      console.error(err);
      alert("Error starting quiz. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const goToSpin = () => {
    if (answers.includes(-1)) {
      alert("Please answer all questions!");
      return;
    }

    const score = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
    const percentage = Math.round((score / questions.length) * 100);

    if (percentage < 75) {
      alert(`Score: ${percentage}%. You need 75% to unlock the spin.`);
      return;
    }

    const queryString = `?name=${encodeURIComponent(
      `${firstName} ${lastName}`
    )}&score=${score}&total=${questions.length}&answers=${answers.join(
      ","
    )}&token=${sessionToken}`;

    window.location.href = `/spin${queryString}`;
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-slate-50 selection:bg-blue-200 selection:text-blue-900">
      <SocialSideBar />
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-blue-100 to-purple-100 blur-[80px] opacity-60 mix-blend-multiply animate-float" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-yellow-100 to-orange-100 blur-[80px] opacity-60 mix-blend-multiply" style={{ animationDuration: '8s' }} />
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