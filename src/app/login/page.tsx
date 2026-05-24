"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { SteamLogo } from "@/components/SteamLogo";

function LoginForm() {
  const router = useRouter();
  const [returnTo, setReturnTo] = useState("/admin");

  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("from");
    if (from && from.startsWith("/admin")) setReturnTo(from);
  }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await cred.user.getIdToken();
      const sessionRes = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const sessionBody = (await sessionRes.json().catch(() => ({}))) as {
        message?: string;
        errorCode?: string;
        hint?: string;
      };

      if (sessionRes.status === 403) {
        throw new Error("Admin access required. Use an allowlisted email or Firebase admin claim.");
      }
      if (!sessionRes.ok) {
        const detail = [sessionBody.message, sessionBody.errorCode, sessionBody.hint]
          .filter(Boolean)
          .join(" — ");
        throw new Error(detail || "Session cookie could not be set.");
      }
      router.replace(returnTo.startsWith("/admin") ? returnTo : "/admin");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Login failed.";
      alert(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md bg-white p-8 md:p-12 border border-slate-200 shadow-sm">
        <div className="text-center mb-10">
          <SteamLogo className="h-16 w-auto mx-auto mb-6 object-contain" />
          <h1 className="text-sm font-bold text-slate-500 uppercase tracking-[0.2em] border-b border-slate-100 pb-4">
            Administrator Portal
          </h1>
        </div>

        <form onSubmit={login} className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@steamenergy.com"
              className="w-full bg-slate-50 border border-slate-200 p-4 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-50 border border-slate-200 p-4 text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-900 text-white py-4 font-bold text-sm uppercase tracking-widest hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Authenticating..." : "Login"}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-slate-400">
          Protected area. Authorized personnel only.
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <LoginForm />;
}
