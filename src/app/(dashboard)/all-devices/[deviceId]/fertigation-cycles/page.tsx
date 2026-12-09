import { getAuthSession } from "@/lib/auth/session";
import FertigationCyclesView from "@/features/devices/components/fertigation-cycles-view";

export default async function AllDevicesFertigationCyclesPage({
    params,
}: {
    params: Promise<{ deviceId: string }>;
}) {
    const resolvedParams = await params;
    const deviceId = Number(resolvedParams.deviceId);
    await getAuthSession();

    return <FertigationCyclesView deviceId={deviceId} />;
}
