// src/services/registrationService.ts
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
  doc,
  setDoc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

const normalizeName = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

const generateFingerprint = () => {
  if (typeof document === 'undefined') return "";
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  let canvasData = "";
  if (ctx) {
    ctx.textBaseline = "top";
    ctx.font = "14px Arial";
    ctx.fillText("steam-fingerprint-v3", 2, 2);
    canvasData = canvas.toDataURL();
  } else {
    canvasData = "no-canvas_" + crypto.randomUUID();
  }
  return btoa(
    [
      navigator.userAgent,
      navigator.language,
      screen.width + "x" + screen.height,
      screen.colorDepth,
      screen.pixelDepth,
      new Date().getTimezoneOffset(),
      canvasData,
    ].join("|")
  ).slice(0, 128);
};

const getOrCreateFingerprint = (): string => {
  if (typeof window === 'undefined') return "";
  let fp = localStorage.getItem("steam_fingerprint");
  if (!fp) {
    fp = generateFingerprint();
    localStorage.setItem("steam_fingerprint", fp);
  }
  return fp;
};

export function useRegistration() {
  const [ip, setIp] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("https://api.ipify.org?format=json")
      .then((r) => r.json())
      .then((d) => setIp(d.ip))
      .catch(() => setIp("unknown"));
  }, []);

  // Updated signature to accept optional fingerprint
  const registerAndStart = async (firstName: string, lastName: string, providedFingerprint?: string): Promise<boolean> => {
    if (!firstName.trim() || !lastName.trim()) return false;

    setIsLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const normalized = normalizeName(fullName);
    
    // Use the provided fingerprint or fall back to generating one
    const fingerprint = providedFingerprint || getOrCreateFingerprint();
    const existingToken = localStorage.getItem("steam_session_token");

    try {
      // 1. Block by existing session token (optional legacy check)
      if (existingToken) {
        const tokenDoc = await getDoc(doc(db, "registrations", fingerprint));
        if (tokenDoc.exists()) {
          // If the fingerprint doc exists, this user is already registered
          // We can just let them proceed to the quiz instead of alerting/blocking if that's the desired flow,
          // OR block them if strict one-entry logic is required.
          // Based on your previous flow, we'll return true to allow them to continue if they refreshed,
          // or false/alert if you want to block re-entry.
          // Let's stick to the strict block logic for now based on your code:
          alert("You have already participated with this browser!");
          setIsLoading(false);
          return false;
        }
      }

      // 2. Block by fingerprint (document ID)
      const regDoc = await getDoc(doc(db, "registrations", fingerprint));
      if (regDoc.exists()) {
        alert("This device has already participated.");
        setIsLoading(false);
        return false;
      }

      // 3. Block by name (using name_ prefix as ID)
      const nameDoc = await getDoc(doc(db, "registrations", `name_${normalized}`));
      if (nameDoc.exists()) {
        alert(`The name "${fullName}" has already been registered. One entry per person.`);
        setIsLoading(false);
        return false;
      }

      // All clear → register using fingerprint as ID
      const newToken = crypto.randomUUID();
      localStorage.setItem("steam_session_token", newToken);

      // Main registration
      await setDoc(doc(db, "registrations", fingerprint), {
        fullName: fullName.toUpperCase(),
        normalizedName: normalized,
        ip: ip || "unknown",
        fingerprint,
        sessionToken: newToken,
        userAgent: navigator.userAgent,
        registeredAt: serverTimestamp(),
      });

      // Block future same-name attempts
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