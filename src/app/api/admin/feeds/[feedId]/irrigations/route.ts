import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

// POST /api/admin/feeds/[feedId]/irrigations -> POST {BACKEND_URL}/api/v1/admin/feeds/{feedId}/irrigations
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
            `${BACKEND_URL}/api/v1/admin/feeds/${id}/irrigations`,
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
            errorMessage: "Invalid response from feed irrigation service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Add Feed Irrigation API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to add feed irrigation",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
