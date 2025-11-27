// src/app/page.tsx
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

const toProperCase = (str: string) =>
  str.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

export default function Home() {
  const router = useRouter();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [stage, setStage] = useState<"name" | "quiz">("name");

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [ip, setIp] = useState<string | null>(null);

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then(r => r.json())
      .then(d => setIp(d.ip))
      .catch(() => setIp("unknown"));
  }, []);

  useEffect(() => {
    const q = query(collection(db, "questions"), orderBy("order"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Question));
      setQuestions(list);
      setAnswers(new Array(list.length).fill(-1));
    });
    return unsub;
  }, []);

  const startQuiz = async () => {
    if (!firstName.trim() || !lastName.trim()) return alert("Enter both names");
    if (!ip) return;

    const fullName = `${toProperCase(firstName)} ${toProperCase(lastName)}`;
    const snap = await getDocs(query(
      collection(db, "submissions"),
      where("ip", "==", ip),
      where("fullName", "==", fullName)
    ));
    if (!snap.empty) return alert("You've already played!");

    setFirstName(toProperCase(firstName));
    setLastName(toProperCase(lastName));
    setStage("quiz");
  };

  const goToSpin = () => {
    if (answers.includes(-1)) return alert("Answer all questions first!");
  
    const score = answers.filter((a, i) => a === questions[i]?.correctIndex).length;
    const percentage = Math.round((score / questions.length) * 100);
  
    if (percentage < 75) {
      alert(`You scored ${percentage}% — you need 75%+ to spin the wheel!`);
      return;
    }
  
    // Pass ALL needed data including IP
    router.push(`/spin?
      name=${encodeURIComponent(`${firstName} ${lastName}`)}
      &score=${score}
      &total=${questions.length}
      &answers=${answers.join(",")}
      &ip=${ip || "unknown"}
    `.replace(/\s+/g, ""));
  };

  if (stage === "name") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-blue-900 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl shadow-2xl p-12 max-w-md w-full text-center">
          <h1 className="text-5xl font-bold text-black mb-6">Steam Energy Quiz</h1>
          <p className="text-xl text-zinc-600 mb-10">Enter your name to begin</p>
          <div className="space-y-6">
            <input placeholder="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full px-6 py-5 text-xl border-2 border-zinc-300 rounded-2xl" />
            <input placeholder="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full px-6 py-5 text-xl border-2 border-zinc-300 rounded-2xl" />
            <button onClick={startQuiz} disabled={!ip} className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white text-2xl font-bold py-6 rounded-2xl disabled:opacity-50">
              Start Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white py-12 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl font-bold mb-4">Welcome, {firstName} {lastName}!</h1>
        <p className="text-xl text-zinc-400 mb-10">Answer all questions → Spin to win!</p>

        {questions.map((q, i) => (
          <div key={q.id} className="bg-zinc-900 rounded-2xl p-8 mb-8">
            <h2 className="text-2xl font-bold mb-6">Q{i + 1}. {q.text}</h2>
            <div className="space-y-4">
              {q.options.map((opt, j) => (
                <label key={j} className={`block p-6 rounded-xl border-2 cursor-pointer text-lg transition ${answers[i] === j ? "bg-purple-600 border-purple-600" : "border-zinc-700 hover:border-purple-500"}`}>
                  <input type="radio" name={`q${i}`} checked={answers[i] === j} onChange={() => {
                    const a = [...answers];
                    a[i] = j;
                    setAnswers(a);
                  }} className="hidden" />
                  <span>{String.fromCharCode(65 + j)}. {opt}</span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <button
          onClick={goToSpin}
          className="w-full bg-gradient-to-r from-yellow-500 to-orange-600 text-black text-3xl font-bold py-8 rounded-3xl hover:from-yellow-400 hover:to-orange-500 transition shadow-2xl"
        >
          Next → Spin the Wheel
        </button>
      </div>
    </div>
  );
}