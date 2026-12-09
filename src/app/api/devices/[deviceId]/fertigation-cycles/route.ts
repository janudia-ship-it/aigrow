import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/devices/[deviceId]/fertigation-cycles -> GET {BACKEND_URL}/api/v1/devices/{deviceId}/history
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ deviceId: string }> }
) {
    try {
        const { deviceId } = await params;
        const id = Number(deviceId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid device ID.",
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

        const searchParams = request.nextUrl.searchParams;
        const from = searchParams.get("from");
        const to = searchParams.get("to");

        if (!from || !to) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Query parameters 'from' and 'to' are required (e.g. 2026-11-19T00:00:00).",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        const targetUrl = new URL(
            `${BACKEND_URL}/api/v1/devices/${id}/history`
        );
        targetUrl.searchParams.set("from", from);
        targetUrl.searchParams.set("to", to);

        const feedId = searchParams.get("feedId");
        if (feedId) targetUrl.searchParams.set("feedId", feedId);

        const completed = searchParams.get("completed");
        if (completed !== null && completed !== "") {
            targetUrl.searchParams.set("completed", completed);
        }

        const trigger = searchParams.get("trigger");
        if (trigger) targetUrl.searchParams.set("trigger", trigger);

        const page = searchParams.get("page");
        if (page) targetUrl.searchParams.set("page", page);

        const pageSize = searchParams.get("pageSize");
        if (pageSize) targetUrl.searchParams.set("pageSize", pageSize);

        const url = targetUrl.toString();

        const response = await fetch(url, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            cache: "no-store",
        });

        const rawText = await response.text();
        let result: unknown = null;
        try {
            result = rawText ? JSON.parse(rawText) : null;
        } catch {
            result = null;
        }

        if (!result || typeof result !== "object") {
            console.error(
                `Get Fertigation Cycles non-JSON response (${response.status}) from ${url}:`,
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
        console.error("Get Fertigation Cycles API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to fetch fertigation cycles",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
