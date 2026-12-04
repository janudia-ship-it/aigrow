import { BACKEND_URL } from "@/lib/api/api-config";
import type { RefreshTokenApiResponse } from "@/features/auth/types/auth.types";

interface RefreshCallResult {
  ok: boolean;
  status: number;
  result: RefreshTokenApiResponse;
}

// In-memory single-flight map keyed by the refreshToken string.
// Prevents concurrent requests (e.g., focus + visibilitychange + API 401s)
// from sending the same single-use refreshToken twice and triggering 2006.
const inFlightRefreshes = new Map<string, Promise<RefreshCallResult>>();

export async function refreshWithBackendSingleFlight(
  refreshToken: string
): Promise<RefreshCallResult> {
  const existing = inFlightRefreshes.get(refreshToken);
  if (existing) {
    return existing;
  }

  const promise = (async (): Promise<RefreshCallResult> => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ refreshToken }),
        cache: "no-store",
      });

      const result: RefreshTokenApiResponse = await response.json().catch(() => ({
        errorCode: 500,
        errorMessage: "Invalid response from auth server",
        success: false,
        message: null,
        data: null,
      }));

      return {
        ok: response.ok && result.success && !!result.data,
        status: response.status,
        result,
      };
    } finally {
      // Keep the resolved result cached briefly (2s) so any near-simultaneous
      // request arriving right after rotation still receives the fresh tokens
      // instead of failing with 2006 InvalidRefreshToken.
      setTimeout(() => {
        inFlightRefreshes.delete(refreshToken);
      }, 2000);
    }
  })();

  inFlightRefreshes.set(refreshToken, promise);
  return promise;
}
