import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

async function authorizeAdmin(irrigationIdParam: string) {
    const id = Number(irrigationIdParam);
    if (!Number.isInteger(id) || id <= 0) {
        return {
            errorResponse: NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid feed irrigation ID.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 400 }
            ),
        };
    }

    const session = await getAuthSession();
    if (!session.accessToken) {
        return {
            errorResponse: NextResponse.json(
                {
                    errorCode: 401,
                    errorMessage: "Unauthorized. Please log in.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 401 }
            ),
        };
    }

    const role = session.user?.role?.toLowerCase()?.replace(/\s+/g, "");
    if (role !== "admin" && role !== "superadmin") {
        return {
            errorResponse: NextResponse.json(
                {
                    errorCode: 2002,
                    errorMessage: "Forbidden. Admin or SuperAdmin role required.",
                    success: false,
                    message: null,
                    data: null,
                },
                { status: 403 }
            ),
        };
    }

    return { id, accessToken: session.accessToken };
}

// PUT /api/admin/feed-irrigations/[irrigationId] -> PUT {BACKEND_URL}/api/v1/admin/feed-irrigations/{irrigationId}
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ irrigationId: string }> }
) {
    try {
        const { irrigationId } = await params;
        const id = Number(irrigationId);

        if (!Number.isInteger(id) || id <= 0) {
            return NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid feed irrigation ID.",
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
            `${BACKEND_URL}/api/v1/admin/feed-irrigations/${id}`,
            {
                method: "PUT",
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
        console.error("Update Feed Irrigation API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to update feed irrigation",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}

// DELETE /api/admin/feed-irrigations/[irrigationId] -> DELETE {BACKEND_URL}/api/v1/admin/feed-irrigations/{irrigationId}
export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ irrigationId: string }> }
) {
    try {
        const { irrigationId } = await params;
        const auth = await authorizeAdmin(irrigationId);
        if (auth.errorResponse) return auth.errorResponse;

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/feed-irrigations/${auth.id}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${auth.accessToken}`,
                    "Content-Type": "application/json",
                },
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
        console.error("Delete Feed Irrigation API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to delete feed irrigation",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
