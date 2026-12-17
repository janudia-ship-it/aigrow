import { NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// POST /api/live/tickets
// Proxies to: POST {BACKEND_URL}/api/v1/live/tickets
export async function POST() {
    try {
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

        const response = await fetch(`${BACKEND_URL}/api/v1/live/tickets`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${session.accessToken}`,
            },
            cache: "no-store",
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.success) {
            return NextResponse.json(
                {
                    errorCode: result.errorCode ?? response.status,
                    errorMessage:
                        result.errorMessage || "Failed to obtain live updates ticket.",
                    success: false,
                    message: result.message ?? null,
                    data: null,
                },
                { status: response.status || 500 }
            );
        }

        const baseUrl = BACKEND_URL.replace(/\/+$/, "");

        return NextResponse.json({
            errorCode: 0,
            errorMessage: null,
            success: true,
            message: result.message ?? null,
            data: {
                ticket: result.data?.ticket ?? "",
                hubUrl: `${baseUrl}/hubs/live`,
            },
        });
    } catch (error) {
        console.error("[POST /api/live/tickets] Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage: "Internal server error while requesting live ticket.",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
