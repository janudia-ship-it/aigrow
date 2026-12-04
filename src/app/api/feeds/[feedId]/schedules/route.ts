import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/feeds/[feedId]/schedules -> GET {BACKEND_URL}/api/v1/feeds/{feedId}/schedules
export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ feedId: string }> }
) {
    try {
        const { feedId } = await params;
        const id = Number(feedId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid feed ID.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        const session = await getAuthSession();
        if (!session.accessToken) {
            return NextResponse.json(
                {
                    errorCode: 401,
                    errorMessage: "Unauthorized. Please log in.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 401 }
            );
        }

        const response = await fetch(`${BACKEND_URL}/api/v1/feeds/${id}/schedules`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            cache: "no-store",
        });

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from fertigation schedules service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Get Fertigation Schedules API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to fetch fertigation schedules",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}

// POST /api/feeds/[feedId]/schedules -> POST {BACKEND_URL}/api/v1/feeds/{feedId}/schedules
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ feedId: string }> }
) {
    try {
        const { feedId } = await params;
        const id = Number(feedId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid feed ID.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        const session = await getAuthSession();
        if (!session.accessToken) {
            return NextResponse.json(
                {
                    errorCode: 401,
                    errorMessage: "Unauthorized. Please log in.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 401 }
            );
        }

        const body = await request.json().catch(() => null);
        if (!body) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid JSON request body.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        const response = await fetch(`${BACKEND_URL}/api/v1/feeds/${id}/schedules`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
            cache: "no-store",
        });

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from fertigation schedules service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Add Fertigation Schedule API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to add fertigation schedule",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
