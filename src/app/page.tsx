"use client";

import { useState, useEffect } from "react";
// Removed next/navigation as it was causing build errors
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
// Inline Firebase to avoid import errors
import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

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

// --- INLINE COMPONENTS ---

// 1. SocialSideBar Component
function SocialSideBar() {
  const socials = [
    {
      name: "TikTok",
      url: "https://www.tiktok.com/@steamenergydrink.ke",
      color: "hover:bg-black hover:text-white",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
        </svg>
      )
    },
    {
      name: "Instagram",
      url: "https://www.instagram.com/steamenergydrink/?hl=en",
      color: "hover:bg-pink-600 hover:text-white",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.069-4.85.069-3.204 0-3.584-.012-4.849-.069-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
        </svg>
      )
    },
    {
      name: "Facebook",
      url: "https://www.facebook.com/profile.php?id=61551343893649",
      color: "hover:bg-blue-600 hover:text-white",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
        </svg>
      )
    },
    {
      name: "X",
      url: "https://x.com/steamenergyKe",
      color: "hover:bg-black hover:text-white",
      icon: (
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
        </svg>
      )
    },
    {
      name: "YouTube",
      url: "https://www.youtube.com/@SteamEnergyDrink",
      color: "hover:bg-red-600 hover:text-white",
      icon: (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
        </svg>
      )
    }
  ];

  return (
    <div className="fixed right-0 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-1 pointer-events-none">
      {socials.map((social) => (
        <a
          key={social.name}
          href={social.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`
            pointer-events-auto
            flex items-center justify-center
            w-10 h-10 md:w-12 md:h-12
            bg-white/90 backdrop-blur-sm shadow-md border-l border-t border-b border-slate-200
            text-slate-500 transition-all duration-300
            hover:w-14 hover:pl-2
            rounded-l-md
            ${social.color}
          `}
          title={social.name}
        >
          {social.icon}
        </a>
      ))}
    </div>
  );
}

// 2. IdentityForm Component
function IdentityForm({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  startQuiz,
  isLoading,
  ip,
}: any) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-start pt-24 pb-10 px-4 animate-fade-in overflow-hidden bg-slate-50/50">
      <div className="w-full max-w-[440px] flex flex-col gap-8">
        <div className="text-center flex flex-col items-center">
          <img 
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
            alt="Steam Energy" 
            className="h-20 object-contain mb-6"
          />
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight uppercase border-b-2 border-yellow-400 pb-1 inline-block">
              Player Registration
            </h1>
            <p className="text-slate-500 text-xs font-medium tracking-wide mt-2">
              ENTER YOUR DETAILS TO BEGIN
            </p>
          </div>
        </div>

        <div className="w-full bg-white p-8 shadow-sm border-y md:border border-slate-200">
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 group-focus-within:text-blue-900 transition-colors">
                  First Name
                </label>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
                  placeholder="e.g. PETER"
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 group-focus-within:text-blue-900 transition-colors">
                  Last Name
                </label>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
                  placeholder="e.g. ODHIS"
                />
              </div>

              <button
                onClick={startQuiz}
                disabled={!ip || isLoading || !firstName || !lastName}
                className={`
                  w-full mt-6 py-4 rounded-full font-bold text-sm tracking-[0.15em] uppercase transition-all duration-300
                  ${!ip || isLoading || !firstName || !lastName 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
                    : "bg-blue-900 text-white hover:bg-blue-800 shadow-lg shadow-blue-900/10 hover:shadow-blue-900/20 hover:-translate-y-0.5 active:translate-y-0"}
                `}
              >
                {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        Verifying...
                    </span>
                ) : (
                    "Start Challenge"
                )}
              </button>
            </div>
        </div>
        
        <div className="text-center">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                One Entry Per Person
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
            </p>
        </div>
      </div>
    </div>
  );
}

// 3. QuizBoard Component
function QuizBoard({
  questions,
  answers,
  setAnswers,
  goToSpin,
}: any) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progress = ((currentIndex + 1) / totalQuestions) * 100;

  const handleSelect = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  const handleNext = () => {
    if (isLastQuestion) {
      goToSpin();
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6 h-full flex flex-col justify-start pt-16 pb-6 overflow-hidden">
      
      <div className="flex-shrink-0 flex items-end justify-between mb-6 px-2">
        <div className="flex flex-col gap-2">
          <img 
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
            alt="Steam Energy" 
            className="h-8 md:h-10 object-contain self-start"
          />
          <div className="flex items-baseline gap-2">
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 font-sans tracking-tight leading-none">
              Question {currentIndex + 1}
            </h2>
            <span className="text-sm font-bold text-slate-400">of {totalQuestions}</span>
          </div>
        </div>
        
        <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
                <circle cx="50%" cy="50%" r="45%" stroke="#e2e8f0" strokeWidth="4" fill="transparent" />
                <circle 
                    cx="50%" cy="50%" r="45%" stroke="#002060" strokeWidth="4" 
                    className="transition-all duration-700 ease-out" 
                    fill="transparent"
                    strokeDasharray="283"
                    strokeDashoffset={283 - (283 * progress) / 100}
                    strokeLinecap="round"
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-black text-slate-700">{Math.round(progress)}%</span>
            </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative group perspective-1000 flex flex-col">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-tr from-blue-50 to-slate-50 rounded-full blur-3xl -z-10 opacity-60"></div>

        <div 
            key={currentIndex}
            className="bg-white w-full h-full flex flex-col border border-slate-200 rounded-none animate-fade-in relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-900 via-blue-700 to-yellow-500"></div>

          <div className="flex-shrink-0 flex flex-col items-center justify-center pt-8 pb-6 px-6 md:px-12 text-center relative z-10 bg-white">
            <span className="inline-block mb-4 px-3 py-1 bg-blue-50 text-blue-800 text-[10px] font-bold uppercase tracking-widest rounded-sm">
                Select the correct answer
            </span>
            <h3 className="text-xl md:text-3xl font-bold leading-snug font-sans text-slate-900 max-w-3xl">
              {currentQuestion?.text}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 w-full px-4 md:px-12 pb-8 relative z-10 custom-scrollbar">
            <div className="grid gap-3 w-full max-w-3xl mx-auto">
                {currentQuestion?.options.map((opt: string, index: number) => {
                const isSelected = answers[currentIndex] === index;
                const letter = String.fromCharCode(65 + index);

                return (
                    <button
                    key={index}
                    onClick={() => handleSelect(index)}
                    className={`
                        group relative w-full p-4 md:p-5 text-left transition-all duration-200 border-l-4
                        flex items-center gap-4 md:gap-6 bg-slate-50 hover:bg-slate-100
                        ${
                        isSelected
                            ? "border-l-blue-900 bg-white shadow-lg shadow-slate-200/50 z-20"
                            : "border-l-transparent border border-slate-200 hover:border-slate-300"
                        }
                    `}
                    >
                    <div
                        className={`
                        w-10 h-10 flex items-center justify-center flex-shrink-0 transition-all duration-200 font-black text-sm font-sans rounded-full
                        ${
                            isSelected
                            ? "bg-blue-900 text-white scale-110"
                            : "bg-white border border-slate-300 text-slate-400 group-hover:border-slate-400 group-hover:text-slate-600"
                        }
                        `}
                    >
                        {letter}
                    </div>

                    <span className={`text-base md:text-lg transition-colors leading-tight ${isSelected ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>
                        {opt}
                    </span>
                    
                    <div className={`ml-auto transition-all duration-200 ${isSelected ? "opacity-100 scale-100" : "opacity-0 scale-50"}`}>
                        <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                    </div>
                    </button>
                );
                })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 flex items-center justify-between mt-6 px-2 md:px-0 max-w-4xl mx-auto w-full">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className={`
            group flex items-center gap-2 px-6 py-3 font-bold text-sm text-slate-500 transition-all uppercase tracking-wide
            ${
              currentIndex === 0
                ? "opacity-0 pointer-events-none"
                : "hover:text-slate-900"
            }
          `}
        >
          <span className="text-xl group-hover:-translate-x-1 transition-transform">←</span>
          <span>Back</span>
        </button>

        <button
          onClick={handleNext}
          disabled={answers[currentIndex] === -1}
          className={`
            relative px-8 md:px-10 py-3 md:py-4 font-bold text-sm md:text-base transition-all flex items-center gap-3 uppercase tracking-wider
            ${answers[currentIndex] !== -1 
                ? "bg-slate-900 text-white hover:bg-blue-900 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0" 
                : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }
          `}
        >
          <span>{isLastQuestion ? "Finish & Spin" : "Next Question"}</span>
          <span className={`text-xl transition-transform ${answers[currentIndex] !== -1 ? "group-hover:translate-x-1" : ""}`}>→</span>
        </button>
      </div>

    </div>
  );
}

// 4. StepperHeader Component
function StepperHeader({ stage, questions, answers }: any) {
  const steps = [
    { id: 1, label: "Identity", active: stage === "name", completed: stage === "quiz" },
    { id: 2, label: "Challenge", active: stage === "quiz", completed: false },
    { id: 3, label: "Rewards", active: false, completed: false },
  ];

  const activeStepIndex = steps.findIndex(s => s.active);
  const progressPercentage = (activeStepIndex / (steps.length - 1)) * 100;
  const answeredCount = answers.filter((a: number) => a !== -1).length;
  const quizProgress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return (
    <div className="sticky top-6 z-50 px-4 mb-4 flex justify-center pointer-events-none">
      <div className="pointer-events-auto transition-all duration-500 min-w-[320px] md:min-w-[420px] relative group">
        <div className="relative flex items-center justify-between z-10 py-2">
          <div className="absolute top-1/2 left-2 right-2 h-1 bg-slate-200 -z-20 transform -translate-y-1/2 rounded-full" />
          <div 
            className="absolute top-1/2 left-2 h-1 bg-gradient-to-r from-blue-600 to-purple-600 -z-10 transform -translate-y-1/2 rounded-full transition-all duration-1000 ease-in-out shadow-[0_0_10px_rgba(37,99,235,0.3)]"
            style={{ width: `calc(${progressPercentage}% - 16px)` }} 
          />
          {steps.map((step) => {
            const isActive = step.active;
            const isCompleted = step.completed;
            return (
              <div key={step.id} className="relative flex flex-col items-center group/step cursor-default">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 z-10 border-[3px] ${isActive ? "bg-white border-blue-600 text-blue-600 scale-110 shadow-lg shadow-blue-600/20" : isCompleted ? "bg-gradient-to-br from-blue-600 to-blue-700 border-transparent text-white scale-100 shadow-md" : "bg-slate-100 border-slate-300 text-slate-400 scale-90"}`}>
                  {isCompleted ? (
                    <svg className="w-5 h-5 animate-fade-in" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  ) : (
                    <span className={`text-sm font-black font-sans ${isActive ? "animate-pulse" : ""}`}>{step.id}</span>
                  )}
                  {isActive && <span className="absolute inset-0 rounded-full border-2 border-blue-500 opacity-75 animate-ping"></span>}
                </div>
                <span className={`absolute top-full mt-2 text-[10px] uppercase tracking-widest font-bold whitespace-nowrap transition-all duration-300 ${isActive ? "text-blue-900 transform translate-y-0 opacity-100" : "text-slate-400 transform -translate-y-2 opacity-0 md:opacity-100 md:translate-y-0"}`}>{step.label}</span>
              </div>
            );
          })}
        </div>
        <div className={`absolute -bottom-2 left-2 right-2 h-1 bg-slate-200/50 rounded-full overflow-hidden transition-all duration-500 ${stage === "quiz" ? "opacity-100" : "opacity-0"}`}>
           <div className="h-full bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 transition-all duration-700 ease-out" style={{ width: `${quizProgress}%`, backgroundSize: '200% auto' }} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------

interface Question {
    id?: string;
    text: string;
    options: string[];
    correctIndex: number;
    order: number;
}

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

  // 4. Submit Logic - Replaced router.push with window.location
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