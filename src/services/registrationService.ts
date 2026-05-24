"use client";

import { useState } from "react";
import { useChallengeApiError } from "@/features/challenge/presentation/ChallengeGate";
import {
  isKnownRegistrationError,
  registrationErrorMessage,
} from "@/features/registration/domain/registrationErrors";
import { api, ApiError } from "@/lib/apiClient";
import { campaignApiPath, requestGeolocation } from "@/lib/campaign";
import { getDeviceFingerprint } from "@/lib/deviceFingerprint";
import { getSessionId } from "@/lib/session";
import { generateUUID } from "@/lib/utils";

interface RegisterResponse {
  success: boolean;
  message: string;
  data: {
    sessionId: string;
    fullName: string;
    geoStatus?: string;
    locationId?: string | null;
    ipGeoStatus?: string | null;
  };
}

export function useRegistration() {
  const [isLoading, setIsLoading] = useState(false);
  const reportChallengeApiError = useChallengeApiError();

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
      const { lat, lng } = await requestGeolocation();
      const deviceFp = getDeviceFingerprint();

      await api.post<RegisterResponse>(campaignApiPath("/registrations"), {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        sessionId,
        lat,
        lng,
        deviceId: deviceFp.deviceId,
        deviceFingerprint: deviceFp,
      });

      return true;
    } catch (err) {
      if (reportChallengeApiError(err)) {
        return false;
      }
      if (err instanceof ApiError) {
        if (isKnownRegistrationError(err.code)) {
          alert(registrationErrorMessage(err.code, err.message));
        } else {
          alert("Registration failed. Please check your internet connection.");
        }
      } else if (err instanceof GeolocationPositionError || (err as Error).message?.includes("Geolocation")) {
        alert("Location access is required to participate in this campaign. Please enable GPS and try again.");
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
