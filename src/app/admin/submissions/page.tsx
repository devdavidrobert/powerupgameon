"use client";

import { useState, useEffect } from "react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  Timestamp,
} from "firebase/firestore";
import { db, auth } from "@/infrastructure/firebase/firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";

interface Submission {
  id: string;
  fullName: string;
  firstName: string;
  lastName: string;
  ip: string;
  score: number;
  total: number;
  prize: string;
  submittedAt: Timestamp;
}

export default function SubmissionsPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return unsubAuth;
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "submissions"),
      orderBy("submittedAt", "desc")
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Submission[];
      setSubmissions(data);
    });

    return unsub;
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-zinc-100 flex items-center justify-center">
        <p className="text-xl">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center text-white">
        <div className="text-center">
          <h1 className="text-3xl mb-6">Admin Access Required</h1>
          <a href="/admin" className="bg-purple-600 px-8 py-4 rounded-lg text-xl">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-bold text-zinc-800">
            Submissions Dashboard ({submissions.length})
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-zinc-600">Logged in as {user.email}</span>
            <button
              onClick={() => signOut(auth)}
              className="bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>

        {submissions.length === 0 ? (
          <div className="text-center py-20 text-zinc-500 text-xl">
            No submissions yet. Waiting for players
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <table className="w-full">
            <thead className="bg-zinc-900 text-white">
  <tr>
    <th className="px-6 py-5 text-left">Rank</th>
    <th className="px-6 py-5 text-left">Name</th>
    <th className="px-6 py-5 text-center">Score</th>
    <th className="px-6 py-5 text-center">Prize</th>
    <th className="px-6 py-5 text-center">IP Address</th>
    <th className="px-6 py-5 text-right">Submitted</th>
  </tr>
</thead>
              <tbody>
                {submissions.map((sub, index) => (
                  <tr
                    key={sub.id}
                    className={`border-b hover:bg-zinc-50 transition ${
                      index === 0 ? "bg-yellow-50" : ""
                    }`}
                  >
                    <td className="px-6 py-5 font-bold text-2xl">
                      {index === 0 && "1st"}
                      {index === 1 && "2nd"}
                      {index === 2 && "3rd"}
                      {index > 2 && `${index + 1}th`}
                    </td>
                    <td className="px-6 py-5 font-semibold text-lg">
                      {sub.fullName}
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span className="text-3xl font-bold text-green-600">
                        {sub.score}
                      </span>
                      <span className="text-zinc-500"> / {sub.total}</span>
                    </td>
                    <td className="px-6 py-5 text-center font-semibold text-purple-600">
  {sub.prize || "—"}
</td>
<td className="px-6 py-5 text-center font-mono text-sm">
  {sub.ip}
</td>
                    <td className="px-6 py-5 text-right text-sm text-zinc-600">
                      {sub.submittedAt?.toDate().toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-10 text-center">
          <a
            href="/admin"
            className="bg-purple-600 text-white px-8 py-4 rounded-lg text-lg hover:bg-purple-700"
          >
            ← Back to Question Editor
          </a>
        </div>
      </div>
    </div>
  );
}