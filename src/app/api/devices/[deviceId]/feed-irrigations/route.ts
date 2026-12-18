import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/devices/[deviceId]/feed-irrigations -> GET {BACKEND_URL}/api/v1/devices/{deviceId}/feed-irrigations
export async function GET(
    _request: NextRequest,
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

        const response = await fetch(
            `${BACKEND_URL}/api/v1/devices/${id}/feed-irrigations`,
            {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${session.accessToken}`,
                    "Content-Type": "application/json",
                },
                cache: "no-store",
            }
        );

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from feed irrigations service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("[GET /api/devices/[deviceId]/feed-irrigations] Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage: "Internal server error while fetching feed irrigations.",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
