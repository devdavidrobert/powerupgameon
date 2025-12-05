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
import { generateUUID } from "@/lib/utils";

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

    // Generate fingerprint (do not persist yet)
    let fingerprint = localStorage.getItem("steam_fingerprint");
    if (!fingerprint) {
      fingerprint = generateFingerprint();
    }

    try {
      const fingerprintRef = doc(db, "registrations", fingerprint);
      const submissionRef = doc(db, "submissions", fingerprint);

      const [regSnap, subSnap] = await Promise.all([
        getDoc(fingerprintRef),
        getDoc(submissionRef),
      ]);

      const regData = regSnap.data();
      const hasSubmission = subSnap.exists();

      // BLOCK ONLY IF: registered + submitted + IP matches
      if (regSnap.exists() && hasSubmission && regData?.ip === (ip || "unknown")) {
        alert("You have already participated in this challenge with this device and IP.");
        setIsLoading(false);
        return false;
      }

      // Optional softer block: same fingerprint + submission but different IP (e.g. mobile data switch)
      if (regSnap.exists() && hasSubmission && regData?.ip !== (ip || "unknown")) {
        if (!confirm(
          "We detected a previous participation from this device but with a different network.\n\n" +
          "If this is the same person, click OK to continue (one entry per person rule still applies).\n" +
          "\n\nClick Cancel to avoid duplicate entries."
        )) {
          setIsLoading(false);
          return false;
        }
      }

      // Check name uniqueness (one entry per person)
      const nameDoc = await getDoc(doc(db, "registrations", `name_${normalized}`));
      if (nameDoc.exists()) {
        alert(`The name "${fullName}" has already been registered. One entry per person.`);
        setIsLoading(false);
        return false;
      }

      // Proceed with registration (create or overwrite safely)
      const batch = writeBatch(db);
      const sessionToken = generateUUID();

      localStorage.setItem("steam_session_token", sessionToken);

      // Main registration document
      batch.set(fingerprintRef, {
        fullName: fullName.toUpperCase(),
        normalizedName: normalized,
        ip: ip || "unknown",
        fingerprint,
        sessionToken,
        userAgent: navigator.userAgent,
        registeredAt: serverTimestamp(),
      });

      // Block name
      batch.set(doc(db, "registrations", `name_${normalized}`), {
        blocked: true,
        blockedName: normalized,
        blockedAt: serverTimestamp(),
      });

      // If name changed from previous registration, unblock old name
      if (regSnap.exists() && regData?.normalizedName && regData.normalizedName !== normalized) {
        batch.delete(doc(db, "registrations", `name_${regData.normalizedName}`));
      }

      await batch.commit();

      // Success → persist fingerprint
      confirmFingerprintPersisted(fingerprint);

      return true;
    } catch (err: any) {
      console.error("Registration failed:", err);
      localStorage.setItem("steam_reg_failed", "true");
      localStorage.removeItem("steam_fingerprint");
      localStorage.removeItem("steam_session_token");

      alert("Registration failed. Please try again.");
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { registerAndStart, isLoading, ip };
}