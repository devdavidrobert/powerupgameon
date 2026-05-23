"use client";

import { useState, useEffect, useCallback } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth } from "@/lib/firebase";
import { questionService } from "@/services/questionService";
import type { AdminQuestion } from "@/types/question";

export default function QuestionsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  const [newText, setNewText] = useState("");
  const [newOptions, setNewOptions] = useState(["", "", "", ""]);
  const [newCorrect, setNewCorrect] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editOptions, setEditOptions] = useState(["", "", "", ""]);
  const [editCorrect, setEditCorrect] = useState(0);

  const loadQuestions = useCallback(async () => {
    try {
      const list = await questionService.getAllAdminFull();
      setQuestions([...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadQuestions();
  }, [user, loadQuestions]);

  const addQuestion = async () => {
    if (!newText.trim() || newOptions.some((o) => !o.trim())) return;
    await questionService.create({
      text: newText,
      options: newOptions.map((o) => o.trim()),
      correctIndex: newCorrect,
      order: questions.length + 1,
    });
    setNewText("");
    setNewOptions(["", "", "", ""]);
    setNewCorrect(0);
    await loadQuestions();
  };

  const startEdit = (q: AdminQuestion) => {
    setEditingId(q.id!);
    setEditText(q.text);
    setEditOptions([...q.options]);
    setEditCorrect(q.correctIndex || 0);
  };

  const saveEdit = async () => {
    if (!editingId || !editText.trim() || editOptions.some((o) => !o.trim())) return;
    await questionService.update(editingId, {
      text: editText,
      options: editOptions.map((o) => o.trim()),
      correctIndex: editCorrect,
    });
    setEditingId(null);
    await loadQuestions();
  };

  const deleteQuestion = async (id: string) => {
    if (confirm("Are you sure you want to delete this question?")) {
      await questionService.delete(id);
      await loadQuestions();
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400 font-bold uppercase tracking-widest">
        Loading...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
        <p className="text-slate-500 font-bold uppercase tracking-widest">Access Denied</p>
        <a href="/admin/campaign" className="text-blue-900 underline font-bold">
          Return to Login
        </a>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <img
              src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
              alt="Logo"
              className="h-8 object-contain"
            />
            <div className="h-6 w-px bg-slate-200"></div>
            <h1 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Questions</h1>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/admin/campaign"
              className="text-xs font-bold text-slate-500 hover:text-blue-900 uppercase tracking-wider"
            >
              ← Dashboard
            </a>
            <button
              type="button"
              onClick={() => signOutAdmin()}
              className="text-xs font-bold text-red-600 uppercase tracking-wider"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-slate-200 shadow-sm p-6 md:p-8 mb-10">
          <h2 className="text-lg font-bold text-slate-900 uppercase tracking-tight mb-6 flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-900 rounded-full"></span>
            Add New Question
          </h2>

          <div className="space-y-6">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
                Question Text
              </label>
              <input
                placeholder="Enter question..."
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-900 transition-colors"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {newOptions.map((opt, i) => (
                <div
                  key={i}
                  className={`relative group ${newCorrect === i ? "ring-2 ring-green-500 ring-offset-2" : ""}`}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center border-r border-slate-200 bg-slate-100 text-slate-500 font-bold text-xs">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <input
                    value={opt}
                    onChange={(e) => {
                      const arr = [...newOptions];
                      arr[i] = e.target.value;
                      setNewOptions(arr);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="w-full pl-14 pr-4 py-3 bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-900 transition-colors"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <input
                      type="radio"
                      name="new-correct"
                      checked={newCorrect === i}
                      onChange={() => setNewCorrect(i)}
                      className="w-4 h-4 text-blue-900 focus:ring-blue-900"
                    />
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => void addQuestion()}
              className="bg-blue-900 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/10"
            >
              Create Question
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="pb-4 border-b border-slate-200 mb-6">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              Existing Questions ({questions.length})
            </h3>
          </div>
          {questions.map((q, index) => (
            <div key={q.id} className="bg-white border border-slate-200 p-6 hover:shadow-md transition-shadow">
              {editingId === q.id ? (
                <div className="space-y-6">
                  <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2 py-1 uppercase tracking-widest">
                    Editing Question {index + 1}
                  </span>
                  <input
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 font-semibold text-slate-900 focus:outline-none focus:border-blue-900"
                  />
                  <div className="grid gap-3">
                    {editOptions.map((opt, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="font-bold text-slate-400 w-6 text-center">
                          {String.fromCharCode(65 + i)}
                        </span>
                        <input
                          value={opt}
                          onChange={(e) => {
                            const arr = [...editOptions];
                            arr[i] = e.target.value;
                            setEditOptions(arr);
                          }}
                          className="flex-1 p-2 border border-slate-200 text-sm focus:outline-none focus:border-blue-900"
                        />
                        <input
                          type="radio"
                          name="edit-correct"
                          checked={editCorrect === i}
                          onChange={() => setEditCorrect(i)}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => void saveEdit()}
                      className="bg-green-600 text-white px-6 py-2 text-xs font-bold uppercase tracking-wider hover:bg-green-700"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="bg-slate-200 text-slate-600 px-6 py-2 text-xs font-bold uppercase tracking-wider hover:bg-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <div className="flex gap-4">
                      <span className="text-2xl font-black text-slate-200">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <p className="text-lg font-bold text-slate-900">{q.text}</p>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => startEdit(q)} className="text-blue-600 hover:text-blue-800 p-2">
                        Edit
                      </button>
                      <button
                        onClick={() => void deleteQuestion(q.id!)}
                        className="text-red-400 hover:text-red-600 p-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <div className="pl-12 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
                    {q.options.map((opt, i) => (
                      <p
                        key={i}
                        className={`text-sm flex items-center gap-2 ${
                          i === q.correctIndex ? "text-green-700 font-bold" : "text-slate-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            i === q.correctIndex ? "bg-green-500" : "bg-slate-300"
                          }`}
                        ></span>
                        {String.fromCharCode(65 + i)}. {opt}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
