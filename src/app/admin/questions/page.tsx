"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { onAuthStateChanged, User } from "firebase/auth";
import { signOutAdmin } from "@/lib/adminSession";
import { auth } from "@/lib/firebase";
import { questionService } from "@/services/questionService";
import type { AdminQuestion } from "@/types/question";
import AdminQuestionForm, {
  AdminQuestionSummary,
  emptyFormState,
  formStateToPayload,
  questionToFormState,
  type QuestionFormState,
} from "@/features/questions/presentation/AdminQuestionForm";
import { questionTypeOf } from "@/types/question";

function canSubmitForm(state: QuestionFormState): boolean {
  if (!state.text.trim()) return false;
  switch (state.type) {
    case "multiple_choice":
      return (state.options ?? []).filter((o) => o.label.trim()).length >= 2;
    case "true_false":
      return (state.options ?? []).slice(0, 2).filter((o) => o.label.trim()).length >= 2;
    case "input":
      return true;
    case "rating":
      return (state.rating?.max ?? 0) > (state.rating?.min ?? 0);
    default:
      return false;
  }
}

export default function QuestionsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [reordering, setReordering] = useState(false);
  const dragListRef = useRef<AdminQuestion[] | null>(null);

  const [newForm, setNewForm] = useState<QuestionFormState>(() => emptyFormState(1));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<QuestionFormState | null>(null);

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
    if (!canSubmitForm(newForm)) return;
    await questionService.create({
      ...formStateToPayload(newForm),
      order: questions.length + 1,
    } as AdminQuestion);
    setNewForm(emptyFormState(questions.length + 2));
    await loadQuestions();
  };

  const startEdit = (q: AdminQuestion) => {
    setEditingId(q.id!);
    setEditForm(questionToFormState(q));
  };

  const saveEdit = async () => {
    if (!editingId || !editForm || !canSubmitForm(editForm)) return;
    await questionService.update(editingId, formStateToPayload(editForm));
    setEditingId(null);
    setEditForm(null);
    await loadQuestions();
  };

  const deleteQuestion = async (id: string) => {
    if (confirm("Are you sure you want to delete this question?")) {
      await questionService.delete(id);
      await loadQuestions();
    }
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
    dragListRef.current = [...questions];
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index || !dragListRef.current) return;

    const next = [...dragListRef.current];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(index, 0, moved);
    dragListRef.current = next;
    setQuestions(next);
    setDragIndex(index);
  };

  const handleDragEnd = async () => {
    const ordered = dragListRef.current ?? questions;
    dragListRef.current = null;
    setDragIndex(null);
    setReordering(true);
    try {
      const ids = ordered.map((q) => q.id).filter((id): id is string => Boolean(id));
      if (ids.length !== ordered.length) {
        throw new Error("Missing question id");
      }
      await questionService.reorder(ids);
      await loadQuestions();
    } catch {
      alert("Failed to save question order.");
      await loadQuestions();
    } finally {
      setReordering(false);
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

          <AdminQuestionForm state={newForm} onChange={setNewForm} />

          <button
            type="button"
            disabled={!canSubmitForm(newForm)}
            onClick={() => void addQuestion()}
            className="mt-6 bg-blue-900 text-white px-8 py-3 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-all shadow-lg shadow-blue-900/10 disabled:opacity-40"
          >
            Create Question
          </button>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
              Existing Questions ({questions.length})
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {reordering ? "Saving order..." : "Drag to reorder"}
            </p>
          </div>
          {questions.map((q, index) => (
            <div
              key={q.id ?? `question-${q.order ?? index}`}
              draggable={editingId !== q.id && !reordering}
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragEnd={() => void handleDragEnd()}
              className={`bg-white border border-slate-200 p-6 hover:shadow-md transition-shadow ${
                editingId !== q.id && !reordering ? "cursor-grab active:cursor-grabbing" : ""
              } ${dragIndex === index ? "opacity-60 ring-2 ring-blue-900 ring-offset-2" : ""}`}
            >
              {editingId === q.id && editForm ? (
                <div className="space-y-6">
                  <span className="text-xs font-bold text-blue-900 bg-blue-50 px-2 py-1 uppercase tracking-widest">
                    Editing Question {index + 1}
                  </span>
                  <AdminQuestionForm state={editForm} onChange={setEditForm} questionId={editingId ?? undefined} />
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      disabled={!canSubmitForm(editForm)}
                      onClick={() => void saveEdit()}
                      className="bg-green-600 text-white px-6 py-2 text-xs font-bold uppercase tracking-wider hover:bg-green-700 disabled:opacity-40"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setEditForm(null);
                      }}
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
                      <div className="flex items-center gap-2">
                        <span className="text-slate-300 select-none" title="Drag to reorder">
                          ⠿
                        </span>
                        <span className="text-2xl font-black text-slate-200">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                      <div>
                        <p className="text-lg font-bold text-slate-900">{q.text}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                          {questionTypeOf(q).replace("_", " ")}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(q)}
                        className="text-blue-600 hover:text-blue-800 p-2"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteQuestion(q.id!)}
                        className="text-red-400 hover:text-red-600 p-2"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <AdminQuestionSummary q={q} />
                </div>
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
