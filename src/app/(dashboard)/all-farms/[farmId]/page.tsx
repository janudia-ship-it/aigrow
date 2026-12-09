import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getAuthSession } from "@/lib/auth/session";
import { farmService } from "@/features/farms/services/farm-service";
import FarmCard from "@/features/farms/components/farm-card";

export default async function AllFarmsDetailPage({
    params,
}: {
    params: Promise<{ farmId: string }>;
}) {
    const { farmId } = await params;
    const id = Number(farmId);

    if (!Number.isInteger(id) || id <= 0) {
        notFound();
    }

    const { user, accessToken } = await getAuthSession();
    if (!user || !accessToken) {
        redirect("/login");
    }

    const result = await farmService.getFarmById(id, accessToken).catch(() => null);
    if (!result?.success || !result.data) {
        notFound();
    }

    return (
        <div className="space-y-4">
            <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-1.5 sm:gap-2 flex-wrap text-xs sm:text-sm text-gray-500 dark:text-gray-400"
            >
                <Link
                    href="/all-farms"
                    className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition"
                >
                    All farms
                </Link>
                <ChevronRight size={14} className="text-gray-400 shrink-0" />
                <span className="font-medium text-gray-900 dark:text-gray-100">
                    {result.data.name}
                </span>
            </nav>
            <FarmCard farm={result.data} currentUser={user} />
        </div>
    );
}
