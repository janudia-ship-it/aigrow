import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/devices/[deviceId]/fertigation-cycles/[cycleId]/readings -> GET {BACKEND_URL}/api/v1/devices/{deviceId}/fertigation-cycles/{cycleId}/readings
export async function GET(
    _request: NextRequest,
    { params }: { params: Promise<{ deviceId: string; cycleId: string }> }
) {
    try {
        const { deviceId, cycleId } = await params;
        const devId = Number(deviceId);
        const cycId = Number(cycleId);

        if (!Number.isInteger(devId) || devId <= 0 || !Number.isInteger(cycId) || cycId <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid device ID or cycle ID.",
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
            `${BACKEND_URL}/api/v1/devices/${devId}/fertigation-cycles/${cycId}/readings`,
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
