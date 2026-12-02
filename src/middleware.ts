import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  USER_PROFILE_COOKIE,
} from "@/lib/auth/session";
import { BACKEND_URL } from "@/lib/api/api-config";
import type { RefreshTokenApiResponse } from "@/features/auth/types/auth.types";

const PROTECTED_ROUTES = [
  "/dashboard",
  "/profile",
  "/settings",
  "/farm",
  "/devices",
  "/sensors",
  "/actuators",
];
const AUTH_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const isSessionExpired =
    request.nextUrl.searchParams.get("sessionExpired") === "true";

  const isProtectedRoute = PROTECTED_ROUTES.some((route) =>
    pathname.startsWith(route)
  );
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));

  // If landing on an auth page with sessionExpired flag, clear stale cookies so user stays on login
  if (isAuthRoute && isSessionExpired) {
    const response = NextResponse.next();
    response.cookies.delete(ACCESS_TOKEN_COOKIE);
    response.cookies.delete(REFRESH_TOKEN_COOKIE);
    response.cookies.delete(USER_PROFILE_COOKIE);
    return response;
  }

  // If attempting to access a protected route without a valid token:
  if (isProtectedRoute && !token) {
    // If a refresh token is present, attempt silent refresh
    if (refreshToken) {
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
          errorMessage: "Failed to parse auth response",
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

          const response = NextResponse.next();
          response.cookies.set(ACCESS_TOKEN_COOKIE, authData.accessToken, {
            httpOnly: true,
            secure: isProd,
            sameSite: "lax",
            path: "/",
            maxAge: accessMaxAge,
          });
          response.cookies.set(REFRESH_TOKEN_COOKIE, authData.refreshToken, {
            httpOnly: true,
            secure: isProd,
            sameSite: "lax",
            path: "/",
            maxAge: refreshMaxAge,
          });
          response.cookies.set(USER_PROFILE_COOKIE, JSON.stringify(authData.user), {
            httpOnly: false,
            secure: isProd,
            sameSite: "lax",
            path: "/",
            maxAge: refreshMaxAge,
          });

          return response;
        }
      } catch (err) {
        console.error("Middleware refresh token failed:", err);
      }
    }

    // Refresh failed or no refreshToken -> redirect to login
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    if (refreshToken) {
      loginUrl.searchParams.set("sessionExpired", "true");
    }
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete(ACCESS_TOKEN_COOKIE);
    response.cookies.delete(REFRESH_TOKEN_COOKIE);
    response.cookies.delete(USER_PROFILE_COOKIE);
    return response;
  }

  // If already authenticated and visiting an auth route, redirect to dashboard
  if (isAuthRoute && (token || refreshToken)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, public assets with extensions (.svg, .png, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

