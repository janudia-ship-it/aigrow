import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/api/api-config";
import { getAuthSession } from "@/lib/auth/session";

async function authorizeAdmin(tankIdParam: string) {
    const id = Number(tankIdParam);
    if (!Number.isInteger(id) || id <= 0) {
        return {
            errorResponse: NextResponse.json(
                {
                    errorCode: 1000,
                    errorMessage: "Invalid fertilizer tank ID.",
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

// PUT /api/admin/fertilizer-tanks/[tankId] -> PUT {BACKEND_URL}/api/v1/admin/fertilizer-tanks/{tankId}
export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ tankId: string }> }
) {
    try {
        const { tankId } = await params;
        const auth = await authorizeAdmin(tankId);
        if (auth.errorResponse) return auth.errorResponse;

        const body = await request.json().catch(() => ({}));

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/fertilizer-tanks/${auth.id}`,
            {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${auth.accessToken}`,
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
        console.error("Update Fertilizer Tank API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to update fertilizer tank",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}

// DELETE /api/admin/fertilizer-tanks/[tankId] -> DELETE {BACKEND_URL}/api/v1/admin/fertilizer-tanks/{tankId}
export async function DELETE(
    _request: NextRequest,
    { params }: { params: Promise<{ tankId: string }> }
) {
    try {
        const { tankId } = await params;
        const auth = await authorizeAdmin(tankId);
        if (auth.errorResponse) return auth.errorResponse;

        const response = await fetch(
            `${BACKEND_URL}/api/v1/admin/fertilizer-tanks/${auth.id}`,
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
            errorMessage: "Invalid response from fertilizer tank service",
            success: false,
            message: null,
            data: null,
        }));

        return NextResponse.json(result, { status: response.status });
    } catch (error) {
        console.error("Delete Fertilizer Tank API Error:", error);
        return NextResponse.json(
            {
                errorCode: 500,
                errorMessage:
                    error instanceof Error && error.message === "fetch failed"
                        ? "Unable to connect to backend server."
                        : "Failed to delete fertilizer tank",
                success: false,
                message: null,
                data: null,
            },
            { status: 500 }
        );
    }
}
