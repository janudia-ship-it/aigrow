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

    // Force full page redirect to login with query param so login page shows notification
    window.location.href = "/login?sessionExpired=true";
  };

  useEffect(() => {
    const originalFetch = window.fetch;
    let refreshPromise: Promise<boolean> | null = null;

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

          if (res.ok) {
            const data = await res.json().catch(() => ({}));
            if (data.success) {
              return true;
            }
          }

          const errData = await res.json().catch(() => ({}));
          const isExpired =
            res.status === 401 ||
            errData.sessionExpired ||
            errData.errorCode === 2006 ||
            errData.errorCode === 2008 ||
            errData.errorCode === 2005;

          if (isExpired) {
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
        url.includes("/login");

      const response = await originalFetch(...args);

      if (response.status === 401 && !isAuthUrl && !isTerminating.current) {
        // Attempt silent token refresh
        const refreshed = await requestTokenRefresh();
        if (refreshed) {
          // Retry the original request with the fresh token cookies
          return originalFetch(...args);
        }
      }

      return response;
    };

    // 2. Periodic heartbeat & visibility/focus listener
    const verifySession = async () => {
      if (isTerminating.current) return;
      try {
        const res = await originalFetch("/api/auth/session", {
          method: "GET",
          cache: "no-store",
        });

        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          if (
            data.sessionExpired ||
            data.errorCode === AuthErrorCode.SESSION_EXPIRED_OTHER_DEVICE ||
            data.errorCode === 2008 ||
            data.errorCode === 2006
          ) {
            handleSessionExpired();
          }
        }
      } catch {
        // Network blip, ignore
      }
    };

    // Check periodically every 60 seconds
    const intervalId = setInterval(verifySession, 60000);

    // Check when user switches tabs or window gains focus
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        verifySession();
      }
    };
    const onFocus = () => {
      verifySession();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      window.fetch = originalFetch;
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return null;
}

