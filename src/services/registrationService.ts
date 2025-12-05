// src/services/registrationService.ts
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
  doc,
  getDoc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { generateFingerprint, confirmFingerprintPersisted } from "@/lib/fingerprint";
import { generateUUID } from "@/lib/utils"; // Import the polyfill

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
    lastName: string
  ): Promise<boolean> => {
    if (!firstName.trim() || !lastName.trim()) return false;

    setIsLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const normalized = normalizeName(fullName);

    // Generate or reuse fingerprint (but don't trust it yet)
    let fingerprint = localStorage.getItem("steam_fingerprint");
    if (!fingerprint) {
      fingerprint = generateFingerprint();
    }

    try {
      // 1. Check if device already registered
      const regDoc = await getDoc(doc(db, "registrations", fingerprint));
      if (regDoc.exists()) {
        alert("This device has already participated.");
        setIsLoading(false);
        return false;
      }

      // 2. Check if name already used
      const nameDoc = await getDoc(doc(db, "registrations", `name_${normalized}`));
      if (nameDoc.exists()) {
        alert(`The name "${fullName}" has already been registered. One entry per person.`);
        setIsLoading(false);
        return false;
      }

      // 3. Atomic registration using batch
      const batch = writeBatch(db);
      const newToken = generateUUID(); // Use polyfill

      // Save session token early (for spin page)
      localStorage.setItem("steam_session_token", newToken);

      // Main registration (by fingerprint)
      batch.set(doc(db, "registrations", fingerprint), {
        fullName: fullName.toUpperCase(),
        normalizedName: normalized,
        ip: ip || "unknown",
        fingerprint,
        sessionToken: newToken,
        userAgent: navigator.userAgent,
        registeredAt: serverTimestamp(),
      });

      // Name block document
      batch.set(doc(db, "registrations", `name_${normalized}`), {
        blocked: true,
        blockedName: normalized,
        blockedAt: serverTimestamp(),
      });

      // Commit both or neither
      await batch.commit();

      // SUCCESS: Now it's safe to persist the fingerprint
      confirmFingerprintPersisted(fingerprint);

      return true;
    } catch (err: any) {
      console.error("Registration failed:", err);

      // CRITICAL: Mark failure and clear potentially poisoned fingerprint
      localStorage.setItem("steam_reg_failed", "true");
      localStorage.removeItem("steam_fingerprint");
      localStorage.removeItem("steam_session_token");

      alert("Registration failed. Please try again — a new attempt will be allowed.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { registerAndStart, isLoading, ip };
}