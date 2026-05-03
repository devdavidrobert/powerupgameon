/**
 * registrationService.ts
 * Player registration through the REST API.
 * Keeps the same useRegistration() hook interface.
 */

"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/apiClient";
import { getSessionId } from "@/lib/session";
import { generateUUID } from "@/lib/utils";

interface RegisterResponse {
  success: boolean;
  message: string;
  data: { sessionId: string; fullName: string };
}

export function useRegistration() {
  const [isLoading, setIsLoading] = useState(false);

  const registerAndStart = async (firstName: string, lastName: string): Promise<boolean> => {
    if (!firstName.trim() || !lastName.trim()) return false;

    setIsLoading(true);

    let sessionId = "";
    try {
      sessionId = getSessionId();
    } catch {
      sessionId = generateUUID();
    }

    try {
      await api.post<RegisterResponse>("/registrations", {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        sessionId,
      });

      return true;
    } catch (err) {
      if (err instanceof ApiError) {
        if (
          err.code === "SESSION_COOLDOWN" ||
          err.code === "NAME_TAKEN" ||
          err.code === "CHALLENGE_NOT_STARTED" ||
          err.code === "CHALLENGE_ENDED"
        ) {
          alert(err.message);
        } else {
          alert("Registration failed. Please check your internet connection.");
        }
      } else {
        alert("Registration failed. Please try again.");
      }
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  return { registerAndStart, isLoading };
}
