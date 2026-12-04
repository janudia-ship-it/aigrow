"use client";

import { useEffect, useRef } from "react";
import { AuthErrorCode } from "@/features/auth/types/auth.types";

export function SessionGuard() {
  const isTerminating = useRef(false);

  const handleSessionExpired = async () => {
    if (isTerminating.current) return;
    isTerminating.current = true;

    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Continue even if logout API fails
    }

    window.location.href = "/login?sessionExpired=true";
  };

  useEffect(() => {
    const originalFetch = window.fetch;
    let refreshPromise: Promise<boolean> | null = null;
    let verifyPromise: Promise<void> | null = null;
    let lastVerifiedAt = 0;

    // Single shared promise to avoid duplicate concurrent refresh requests
    const requestTokenRefresh = async (): Promise<boolean> => {
      if (refreshPromise) return refreshPromise;

      refreshPromise = (async () => {
        try {
          const res = await originalFetch("/api/auth/refresh", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
          });

          const data = await res.json().catch(() => ({}));

          if (res.ok && data.success) {
            lastVerifiedAt = Date.now();
            return true;
          }

          const isTerminalError =
            data.errorCode === AuthErrorCode.INVALID_REFRESH_TOKEN ||
            data.errorCode === AuthErrorCode.SESSION_REPLACED ||
            data.errorCode === 2006 ||
            data.errorCode === 2008 ||
            data.errorCode === 2005;

          if (isTerminalError) {
            handleSessionExpired();
          }
          return false;
        } catch {
          return false;
        } finally {
          refreshPromise = null;
        }
      })();

      return refreshPromise;
    };

    // 1. Intercept client fetch to catch 401, auto-refresh token, and retry request
    window.fetch = async (...args) => {
      const [resource] = args;
      const url =
        typeof resource === "string"
          ? resource
          : resource instanceof Request
          ? resource.url
          : "";

      const isAuthUrl =
        url.includes("/api/auth/login") ||
        url.includes("/api/auth/refresh") ||
        url.includes("/api/auth/logout") ||
        url.includes("/api/auth/session") ||
        url.includes("/login");

      const response = await originalFetch(...args);

      if (response.status === 401 && !isAuthUrl && !isTerminating.current) {
        const refreshed = await requestTokenRefresh();
        if (refreshed) {
          return originalFetch(...args);
        }
      }

      return response;
    };

    // 2. Deduplicated & throttled heartbeat check
    const verifySession = async () => {
      if (isTerminating.current) return;
      // Wait for any in-progress refresh first so we don't race with it
      if (refreshPromise) {
        await refreshPromise;
        return;
      }
      // Prevent back-to-back firing from focus + visibilitychange within 10s
      if (Date.now() - lastVerifiedAt < 10000) return;
      if (verifyPromise) return verifyPromise;

      verifyPromise = (async () => {
        try {
          lastVerifiedAt = Date.now();
          const res = await originalFetch("/api/auth/session", {
            method: "GET",
            cache: "no-store",
          });

          if (res.status === 401) {
            const data = await res.json().catch(() => ({}));
            if (
              data.sessionExpired &&
              (data.errorCode === AuthErrorCode.SESSION_EXPIRED_OTHER_DEVICE ||
                data.errorCode === 2008 ||
                data.errorCode === 2006 ||
                data.errorCode === 2005)
            ) {
              handleSessionExpired();
            }
          }
        } catch {
          // Network blip, ignore
        } finally {
          verifyPromise = null;
        }
      })();

      return verifyPromise;
    };

    const intervalId = setInterval(verifySession, 60000);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifySession();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", verifySession);

    return () => {
      window.fetch = originalFetch;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", verifySession);
    };
  }, []);

  return null;
}
