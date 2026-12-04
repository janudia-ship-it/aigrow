import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

const MIN_CALIBRATION = -999999.9999;
const MAX_CALIBRATION = 999999.9999;
const MAX_4_DECIMALS_REGEX = /^-?\d{1,6}(\.\d{1,4})?$/;

// PUT /api/admin/sensors/[sensorId]/calibration -> PUT {BACKEND_URL}/api/v1/admin/sensors/{sensorId}/calibration
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ sensorId: string }> }
) {
    try {
        const { sensorId } = await params;
        const id = Number(sensorId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid sensor ID.",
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
        const slots = body?.slots;

        if (!Array.isArray(slots) || slots.length !== 9) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "slots must contain exactly 9 values (slot_1 to slot_9).",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            );
        }

        for (let i = 0; i < slots.length; i++) {
            const val = slots[i];
            if (val === null) continue;
            if (
                typeof val !== "number" ||
                !Number.isFinite(val) ||
                val < MIN_CALIBRATION ||
                val > MAX_CALIBRATION ||
                !MAX_4_DECIMALS_REGEX.test(String(val))
            ) {
                return NextResponse.json(
                    {
                        errorCode: 1000,
                        errorMessage: `slot_${i + 1} must be null or a number between -999,999.9999 and 999,999.9999 with at most 4 decimal places.`,
                        success: false,
                        message: null,
                        data: null,
                    },
                    { status: 400 }
                );
            }
        }

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/sensors/${id}/calibration`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${session.accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ slots }),
            }
        );

        const result = await response.json().catch(() => ({
            errorCode: 500,
            errorMessage: "Invalid response from sensor calibration service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Update Sensor Calibration API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to update sensor calibration",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
