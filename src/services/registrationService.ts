// src/services/registrationService.ts
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getPersistedFingerprint } from "@/lib/fingerprint";

const normalizeName = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

export function useRegistration() {
  const [ip, setIp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((r) => r.json())
      .then((d) => setIp(d.ip))
      .catch(() => setIp("unknown"));
  }, []);

  const registerAndStart = async (
    firstName: string,
    lastName: string,
    providedFingerprint?: string
  ): Promise<boolean> => {
    if (!firstName.trim() || !lastName.trim()) return false;

    setIsLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const normalized = normalizeName(fullName);
    const fingerprint = providedFingerprint || getPersistedFingerprint();

    try {
      // Block by fingerprint
      const regDoc = await getDoc(doc(db, "registrations", fingerprint));
      if (regDoc.exists()) {
        alert("This device has already participated.");
        setIsLoading(false);
        return false;
      }

      // Block by name
      const nameDoc = await getDoc(doc(db, "registrations", `name_${normalized}`));
      if (nameDoc.exists()) {
        alert(`The name "${fullName}" has already been registered. One entry per person.`);
        setIsLoading(false);
        return false;
      }

      // Register
      const newToken = crypto.randomUUID();
      localStorage.setItem("steam_session_token", newToken);

      await setDoc(doc(db, "registrations", fingerprint), {
        fullName: fullName.toUpperCase(),
        normalizedName: normalized,
        ip: ip || "unknown",
        fingerprint,
        sessionToken: newToken,
        userAgent: navigator.userAgent,
        registeredAt: serverTimestamp(),
      });

      await setDoc(doc(db, "registrations", `name_${normalized}`), {
        blocked: true,
        blockedName: normalized,
        blockedAt: serverTimestamp(),
      });

      return true;
    } catch (err) {
      console.error("Registration failed:", err);
      alert("Network error. Please try again.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { registerAndStart, isLoading, ip };
}