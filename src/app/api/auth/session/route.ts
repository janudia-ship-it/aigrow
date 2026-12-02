import { NextResponse } from "next/server";
import {
  getAuthSession,
  clearAuthSession,
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  USER_PROFILE_COOKIE,
} from "@/lib/auth/session";
import { BACKEND_URL } from "@/lib/api/api-config";
import { AuthErrorCode } from "@/features/auth/types/auth.types";
import type { RefreshTokenApiResponse } from "@/features/auth/types/auth.types";

async function attemptRefresh(refreshToken: string) {
  try {
    const refreshRes = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });

    const result: RefreshTokenApiResponse = await refreshRes.json().catch(() => ({
      errorCode: 500,
      errorMessage: "Invalid response from auth server",
      success: false,
      message: null,
      data: null,
    }));

    if (refreshRes.ok && result.success && result.data) {
      const authData = result.data;
      const isProd = process.env.NODE_ENV === "production";

      const accessMaxAge = authData.accessTokenExpiresAt
        ? Math.max(60, Math.floor((new Date(authData.accessTokenExpiresAt).getTime() - Date.now()) / 1000))
        : 60 * 15;

      const refreshMaxAge = authData.refreshTokenExpiresAt
        ? Math.max(3600, Math.floor((new Date(authData.refreshTokenExpiresAt).getTime() - Date.now()) / 1000))
        : 60 * 60 * 24 * 7;

      const res = NextResponse.json({
        authenticated: true,
        sessionExpired: false,
        user: authData.user,
      });

      res.cookies.set(ACCESS_TOKEN_COOKIE, authData.accessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: accessMaxAge,
      });

      res.cookies.set(REFRESH_TOKEN_COOKIE, authData.refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: refreshMaxAge,
      });

      res.cookies.set(USER_PROFILE_COOKIE, JSON.stringify(authData.user), {
        httpOnly: false,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: refreshMaxAge,
      });

      return res;
    }

    // Refresh failed -> session really expired or replaced
    await clearAuthSession();
    const isSessionReplaced = result.errorCode === 2008;
    const res = NextResponse.json(
      {
        authenticated: false,
        sessionExpired: true,
        errorCode: result.errorCode || 2006,
        errorMessage:
          result.errorMessage ||
          (isSessionReplaced
            ? "Your session has expired because your account was logged in on another device."
            : "Your session has expired. Please log in again."),
      },
      { status: 401 }
    );
    res.cookies.delete(ACCESS_TOKEN_COOKIE);
    res.cookies.delete(REFRESH_TOKEN_COOKIE);
    res.cookies.delete(USER_PROFILE_COOKIE);
    return res;
  } catch {
    // If backend refresh call fails due to network drop, keep current session alive
    const { user } = await getAuthSession();
    return NextResponse.json({
      authenticated: true,
      user,
      networkError: true,
    });
  }
}

export async function GET() {
  try {
    const { accessToken, refreshToken, user } = await getAuthSession();

    // If no access token but refresh token exists, silently refresh
    if (!accessToken && refreshToken) {
      return attemptRefresh(refreshToken);
    }

    if (!accessToken && !refreshToken) {
      return NextResponse.json(
        { authenticated: false, sessionExpired: false },
        { status: 401 }
      );
    }

    const response = await fetch(`${BACKEND_URL}/api/v1/auth/me`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
    });

    // If 401 from backend, access token expired -> attempt refresh!
    if (response.status === 401) {
      if (refreshToken) {
        return attemptRefresh(refreshToken);
      }
      await clearAuthSession();
      const res = NextResponse.json(
        {
          authenticated: false,
          sessionExpired: true,
          errorCode: 2006,
          errorMessage: "Your session has expired. Please log in again.",
        },
        { status: 401 }
      );
      res.cookies.delete(ACCESS_TOKEN_COOKIE);
      res.cookies.delete(REFRESH_TOKEN_COOKIE);
      res.cookies.delete(USER_PROFILE_COOKIE);
      return res;
    }

    const data = await response.json().catch(() => ({}));

    // Check if session was terminated or invalidated on another device
    const isExpiredByOtherDevice =
      data.errorCode === AuthErrorCode.SESSION_EXPIRED_OTHER_DEVICE ||
      data.errorCode === 2008 ||
      (typeof data.errorMessage === "string" &&
        data.errorMessage.toLowerCase().includes("session"));

    if (isExpiredByOtherDevice) {
      await clearAuthSession();
      const res = NextResponse.json(
        {
          authenticated: false,
          sessionExpired: true,
          errorCode: data.errorCode || AuthErrorCode.SESSION_EXPIRED_OTHER_DEVICE,
          errorMessage:
            data.errorMessage ||
            "Your session has expired because your account was logged in on another device.",
        },
        { status: 401 }
      );
      res.cookies.delete(ACCESS_TOKEN_COOKIE);
      res.cookies.delete(REFRESH_TOKEN_COOKIE);
      res.cookies.delete(USER_PROFILE_COOKIE);
      return res;
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          authenticated: false,
          sessionExpired: false,
          errorMessage: data.errorMessage || "Failed to validate session.",
        },
        { status: response.status }
      );
    }

    return NextResponse.json({
      authenticated: true,
      user: data.data || user,
    });
  } catch {
    // If backend cannot be reached, return cached session to avoid false logouts during network drops
    const { user } = await getAuthSession();
    return NextResponse.json({
      authenticated: true,
      user,
      networkError: true,
    });
  }
}
