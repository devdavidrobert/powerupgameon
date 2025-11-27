"use client";

import { useState, useEffect } from "react";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";
import { auth, db } from "@/infrastructure/firebase/firebase";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp,
} from "firebase/firestore";
import type { Question } from "@/domain/entities/question";

export default function AdminPage() {
  const [user, setUser] = useState<User | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Add form
  const [newText, setNewText] = useState("");
  const [newOptions, setNewOptions] = useState(["", "", "", ""]);
  const [newCorrect, setNewCorrect] = useState(0);

  // Edit form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editOptions, setEditOptions] = useState(["", "", "", ""]);
  const [editCorrect, setEditCorrect] = useState(0);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return unsub;
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(collection(db, "questions"), orderBy("order"));
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Question));
      setQuestions(list);
    });
    return unsub;
  }, [user]);

  const login = (e: React.FormEvent) => {
    e.preventDefault();
    signInWithEmailAndPassword(auth, email, password).catch((err) =>
      alert(err.message)
    );
  };

  const addQuestion = async () => {
    if (!newText.trim() || newOptions.some((o) => !o.trim())) return;

    await addDoc(collection(db, "questions"), {
      text: newText,
      options: newOptions.map((o) => o.trim()),
      correctIndex: newCorrect,
      order: questions.length + 1,
      createdAt: serverTimestamp(),
    });

    setNewText("");
    setNewOptions(["", "", "", ""]);
    setNewCorrect(0);
  };

  const startEdit = (q: Question) => {
    setEditingId(q.id!);
    setEditText(q.text);
    setEditOptions([...q.options]);
    setEditCorrect(q.correctIndex || 0);
  };

  const saveEdit = async () => {
    if (!editingId || !editText.trim() || editOptions.some((o) => !o.trim())) return;

    await updateDoc(doc(db, "questions", editingId), {
      text: editText,
      options: editOptions.map((o) => o.trim()),
      correctIndex: editCorrect,
    });

    setEditingId(null);
  };

  const deleteQuestion = async (id: string) => {
    if (confirm("Delete permanently?")) {
      await deleteDoc(doc(db, "questions", id));
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center p-4">
        <form onSubmit={login} className="bg-white p-10 rounded-2xl shadow-2xl w-full max-w-md">
          <h1 className="text-3xl font-bold text-center mb-8">Admin Login</h1>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full p-4 border rounded-lg mb-4" required />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full p-4 border rounded-lg mb-6" required />
          <button type="submit" className="w-full bg-black text-white py-4 rounded-lg font-bold text-lg">Login</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-100 p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-4xl font-bold">Quiz Admin</h1>
          <a
  href="/admin/submissions"
  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
>
  View All Submissions
</a>
          <button onClick={() => signOut(auth)} className="bg-red-600 text-white px-6 py-3 rounded-lg">Logout</button>
        </div>

        {/* Add New */}
        <div className="bg-white rounded-2xl p-8 shadow-lg mb-8">
          <h2 className="text-2xl font-bold mb-6">Add Question</h2>
          <input placeholder="Question" value={newText} onChange={(e) => setNewText(e.target.value)} className="w-full p-4 border rounded-lg mb-4" />
          {newOptions.map((opt, i) => (
            <div key={i} className="flex items-center gap-3 mb-3">
              <span className="font-bold w-8">{String.fromCharCode(65 + i)}.</span>
              <input value={opt} onChange={(e) => {
                const arr = [...newOptions];
                arr[i] = e.target.value;
                setNewOptions(arr);
              }} placeholder={`Option ${i + 1}`} className="flex-1 p-3 border rounded" />
              <input type="radio" name="new-correct" checked={newCorrect === i} onChange={() => setNewCorrect(i)} />
            </div>
          ))}
          <button onClick={addQuestion} className="mt-6 bg-green-600 text-white px-8 py-4 rounded-lg font-bold">Add Question</button>
        </div>

        {/* List & Edit */}
        {questions.map((q) => (
          <div key={q.id} className="bg-white rounded-xl p-6 mb-6 shadow">
            {editingId === q.id ? (
              <>
                <input value={editText} onChange={(e) => setEditText(e.target.value)} className="w-full p-3 border rounded mb-4 text-lg font-semibold" />
                {editOptions.map((opt, i) => (
                  <div key={i} className="flex items-center gap-3 mb-3">
                    <span className="font-bold w-8">{String.fromCharCode(65 + i)}.</span>
                    <input value={opt} onChange={(e) => {
                      const arr = [...editOptions];
                      arr[i] = e.target.value;
                      setEditOptions(arr);
                    }} className="flex-1 p-3 border rounded" />
                    <input type="radio" name="edit-correct" checked={editCorrect === i} onChange={() => setEditCorrect(i)} />
                  </div>
                ))}
                <div className="flex gap-3">
                  <button onClick={saveEdit} className="bg-blue-600 text-white px-6 py-3 rounded">Save</button>
                  <button onClick={() => setEditingId(null)} className="bg-gray-500 text-white px-6 py-3 rounded">Cancel</button>
                </div>
              </>
            ) : (
              <>
                <p className="text-xl font-semibold mb-4">{q.text}</p>
                {q.options.map((opt, i) => (
                  <p key={i} className={`mb-2 ${i === q.correctIndex ? "text-green-600 font-bold" : ""}`}>
                    {String.fromCharCode(65 + i)}. {opt} {i === q.correctIndex && "Correct"}
                  </p>
                ))}
                <div className="flex gap-3 mt-6">
                  <button onClick={() => startEdit(q)} className="bg-blue-600 text-white px-6 py-3 rounded">Edit</button>
                  <button onClick={() => deleteQuestion(q.id!)} className="bg-red-600 text-white px-6 py-3 rounded">Delete</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}