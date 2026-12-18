import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/devices/[deviceId]/climate/readings?from=...&to=...&sensorType=...
// Proxies to: GET {BACKEND_URL}/api/v1/devices/{deviceId}/climate/readings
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

        const { searchParams } = request.nextUrl;
        const from = searchParams.get("from");
        const to = searchParams.get("to");
        const sensorType = searchParams.get("sensorType");

        if (!from || !to) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Query parameters 'from' and 'to' are required.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        const targetUrl = new URL(`${BACKEND_URL}/api/v1/devices/${id}/climate/readings`);
        targetUrl.searchParams.set("from", from);
        targetUrl.searchParams.set("to", to);
        if (sensorType) {
            targetUrl.searchParams.set("sensorType", sensorType);
        }

        const response = await fetch(targetUrl.toString(), {
            method: "GET",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
                "Content-Type": "application/json",
            },
            cache: "no-store",
        });

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from climate readings service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("[GET /api/devices/[deviceId]/climate/readings] Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage: "Internal server error while fetching climate readings.",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
