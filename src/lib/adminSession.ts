"use client";

import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";

export async function signOutAdmin(): Promise<void> {
  await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
  await signOut(auth);
}
