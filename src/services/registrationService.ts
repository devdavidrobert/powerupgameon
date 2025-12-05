// src/services/registrationService.ts
import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, getDoc, setDoc, serverTimestamp, writeBatch } from "firebase/firestore";
import { getSessionId } from "@/lib/session";
import { generateUUID } from "@/lib/utils";

const normalizeName = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

export function useRegistration() {
  const [isLoading, setIsLoading] = useState(false);

  const registerAndStart = async (firstName: string, lastName: string): Promise<boolean> => {
    if (!firstName.trim() || !lastName.trim()) return false;

    setIsLoading(true);
    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const normalized = normalizeName(fullName);
    
    // Safety check: Ensure getSessionId didn't fail
    let sessionId = "";
    try {
        sessionId = getSessionId(); 
    } catch(e) {
        // Fallback for strict privacy modes
        sessionId = generateUUID(); 
    }

    try {
      const sessionRef = doc(db, "sessions", sessionId);
      const nameRef = doc(db, "registrations", `name_${normalized}`);

      const [sessionSnap, nameSnap] = await Promise.all([
        getDoc(sessionRef),
        getDoc(nameRef),
      ]);

      // Rule 1: One play per device every 12 hours
      if (sessionSnap.exists() && sessionSnap.data()?.hasPlayed) {
        const playedAt = sessionSnap.data()?.playedAt?.toDate();
        const hoursAgo = playedAt ? (Date.now() - playedAt.getTime()) / (1000 * 60 * 60) : 100;
        if (hoursAgo < 12) {
          alert(`This device has already played in the last 12 hours.\nNext try available in ~${Math.ceil(12 - hoursAgo)} hours.`);
          setIsLoading(false);
          return false;
        }
      }

      // Rule 2: One entry per person (name)
      if (nameSnap.exists()) {
        alert(`The name "${fullName}" has already been registered. One entry per person.`);
        setIsLoading(false);
        return false;
      }

      // Success → Register
      const batch = writeBatch(db);

      batch.set(sessionRef, {
        fullName: fullName.toUpperCase(),
        sessionId,
        hasPlayed: true,
        playedAt: serverTimestamp(),
      });

      batch.set(nameRef, {
        blocked: true,
        fullName: fullName.toUpperCase(),
        blockedAt: serverTimestamp(),
      });

      await batch.commit();

      // WRAP THIS IN TRY/CATCH: Don't fail the whole registration if LocalStorage fails
      try {
        localStorage.setItem("steam_session_token", generateUUID());
      } catch (storageError) {
        console.warn("Could not save session token to local storage (Private Mode?)");
      }

      return true;
    } catch (err: any) {
      console.error(err);
      // Give more specific errors
      if (err.code === 'permission-denied') {
        alert("System busy. Please refresh the page and try again."); // Auth error
      } else {
        alert("Registration failed. Please check your internet connection.");
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { registerAndStart, isLoading };
}