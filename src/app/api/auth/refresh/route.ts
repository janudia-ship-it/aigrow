import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  USER_PROFILE_COOKIE,
} from "@/lib/auth/session";
import type { RefreshTokenApiResponse } from "@/features/auth/types/auth.types";

export async function POST(request: NextRequest) {
  try {
    // 1. Get refresh token from request body or HTTP-only cookie
    const body = await request.json().catch(() => ({}));
    const refreshToken =
      body.refreshToken ||
      request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

    if (!refreshToken) {
      return NextResponse.json(
        {
          success: false,
          sessionExpired: true,
          errorCode: 2006,
          errorMessage: "No refresh token available. Please log in again.",
        },
        { status: 401 }
      );
    }

    // 2. Call backend refresh API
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

    // 3. Handle backend errors
    if (!response.ok || !result.success || !result.data) {
      const isExpired =
        response.status === 401 ||
        result.errorCode === 2006 ||
        result.errorCode === 2008 ||
        result.errorCode === 2005;

      const res = NextResponse.json(
        {
          success: false,
          sessionExpired: isExpired,
          errorCode: result.errorCode || response.status,
          errorMessage:
            result.errorMessage ||
            result.message ||
            "Session expired. Please log in again.",
        },
        { status: response.status >= 400 ? response.status : 401 }
      );

      // If invalid/expired/revoked token or session replaced, clear cookies
      if (isExpired) {
        res.cookies.delete(ACCESS_TOKEN_COOKIE);
        res.cookies.delete(REFRESH_TOKEN_COOKIE);
        res.cookies.delete(USER_PROFILE_COOKIE);
      }

      return res;
    }

    // 4. On success: rotate tokens and update secure cookies
    const authData = result.data;
    const isProd = process.env.NODE_ENV === "production";

    const accessMaxAge = authData.accessTokenExpiresAt
      ? Math.max(60, Math.floor((new Date(authData.accessTokenExpiresAt).getTime() - Date.now()) / 1000))
      : 60 * 15;

    const refreshMaxAge = authData.refreshTokenExpiresAt
      ? Math.max(3600, Math.floor((new Date(authData.refreshTokenExpiresAt).getTime() - Date.now()) / 1000))
      : 60 * 60 * 24 * 7;

    const res = NextResponse.json({
      success: true,
      errorCode: 0,
      message: "Token refreshed successfully",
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
  } catch (error) {
    console.error("Refresh Token API Error:", error);
    return NextResponse.json(
      {
        success: false,
        sessionExpired: false,
        errorCode: 500,
        errorMessage: "Failed to connect to authentication server",
      },
      { status: 500 }
    );
  }
}
