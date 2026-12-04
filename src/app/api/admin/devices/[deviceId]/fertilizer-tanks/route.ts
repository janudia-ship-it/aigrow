import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// GET /api/admin/devices/[deviceId]/fertilizer-tanks -> GET {BACKEND_URL}/api/v1/admin/devices/{deviceId}/fertilizer-tanks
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

        const role = session.user?.role?.toLowerCase()?.replace(/\s+/g, "");
        if (role !== "admin" && role !== "superadmin") {
            return NextResponse.json(
                {
                    errorCode: 2002,
                    errorMessage: "Forbidden. Admin or SuperAdmin role required.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 403 }
            );
        }

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/devices/${id}/fertilizer-tanks`,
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
            errorMessage: "Invalid response from admin fertilizer tanks service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Get Admin Fertilizer Tanks API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to fetch fertilizer tanks",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}

// POST /api/admin/devices/[deviceId]/fertilizer-tanks -> POST {BACKEND_URL}/api/v1/admin/devices/{deviceId}/fertilizer-tanks
export async function POST(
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

        const role = session.user?.role?.toLowerCase()?.replace(/\s+/g, "");
        if (role !== "admin" && role !== "superadmin") {
            return NextResponse.json(
                {
                    errorCode: 2002,
                    errorMessage: "Forbidden. Admin or SuperAdmin role required.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 403 }
            );
        }

        const body = await request.json().catch(() => ({}));

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/devices/${id}/fertilizer-tanks`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${session.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            }
        );

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from fertilizer tank service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Add Fertilizer Tank API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to create fertilizer tank",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
