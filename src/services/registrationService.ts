"use client";

import { useState } from "react";
import { useChallengeApiError } from "@/features/challenge/presentation/ChallengeGate";
import {
  isKnownRegistrationError,
  registrationErrorMessage,
} from "@/features/registration/domain/registrationErrors";
import { campaignRequiresGeolocation } from "@/features/locations/domain/geofenceRequirement";
import { api, ApiError } from "@/lib/apiClient";
import { requestPlayerGeolocation } from "@/features/locations/application/requestPlayerGeolocation";
import {
  geolocationFailureMessage,
  isGeolocationFailure,
} from "@/features/locations/domain/geolocationErrors";
import { campaignApiPath } from "@/lib/campaign";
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

export function useRegistration(requiresGeolocation: boolean) {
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
      const deviceFp = getDeviceFingerprint();
      const payload: Record<string, unknown> = {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        sessionId,
        deviceId: deviceFp.deviceId,
        deviceFingerprint: deviceFp,
      };

      if (campaignRequiresGeolocation(requiresGeolocation)) {
        const { lat, lng } = await requestPlayerGeolocation();
        payload.lat = lat;
        payload.lng = lng;
      }

      await api.post<RegisterResponse>(campaignApiPath("/registrations"), payload);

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
      } else if (requiresGeolocation && isGeolocationFailure(err)) {
        alert(geolocationFailureMessage(err));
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
