import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/fertigation-cycles/[cycleId]/readings -> GET {BACKEND_URL}/api/v1/fertigation-cycles/{cycleId}/readings
export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ cycleId: string }> }
) {
    try {
        const { cycleId } = await params;
        const id = Number(cycleId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid cycle ID.",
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

        const response = await fetch(
            `${BACKEND_URL}/api/v1/fertigation-cycles/${id}/readings`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${session.accessToken}`,
                    "Content-Type": "application/json",
                },
                cache: "no-store",
            }
        );

        const rawText = await response.text();
        let result: unknown = null;
        try {
            result = rawText ? JSON.parse(rawText) : null;
        } catch {
            result = null;
        }

        if (!result || typeof result !== "object") {
            console.error(
                `Get Fertigation Cycle Readings non-JSON response (${response.status}):`,
                rawText.slice(0, 500)
            );
            return NextResponse.json(
                {
                    errorCode: response.status,
                    errorMessage: `Backend returned non-JSON response (HTTP ${response.status} ${response.statusText || ""}).`.trim(),
                    success: false,
                    message: null,
                    data: null,
                },
                { status: response.status || 500 }
            );
        }

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Get Fertigation Cycle Readings API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to fetch fertigation cycle readings",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
