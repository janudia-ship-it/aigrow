import { getAuthSession } from "@/lib/auth/session";
import SensorDetailView from "@/features/devices/components/sensor-detail-view";

export default async function SensorDetailPage({
    params,
}: {
    params: Promise<{ sensorId: string }>;
}) {
    const resolvedParams = await params;
    const sensorId = Number(resolvedParams.sensorId);
    await getAuthSession();

    return (
        <SensorDetailView
            sensorId={sensorId}
        />
    );
}
