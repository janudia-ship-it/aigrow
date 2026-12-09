import { getAuthSession } from "@/lib/auth/session";
import FertigationCycleDetailView from "@/features/devices/components/fertigation-cycle-detail-view";

export default async function AllFarmsDeviceHistoryCycleDetailPage({
    params,
}: {
    params: Promise<{ deviceId: string; cycleId: string }>;
}) {
    const resolvedParams = await params;
    const deviceId = Number(resolvedParams.deviceId);
    const cycleId = Number(resolvedParams.cycleId);
    await getAuthSession();

    return <FertigationCycleDetailView deviceId={deviceId} cycleId={cycleId} />;
}
