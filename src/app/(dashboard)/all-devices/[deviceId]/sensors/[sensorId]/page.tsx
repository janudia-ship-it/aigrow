import { getAuthSession } from "@/lib/auth/session";
import SensorDetailView from "@/features/devices/components/sensor-detail-view";

export default async function AllDevicesSensorDetailPage({
    params,
}: {
    params: Promise<{ deviceId: string; sensorId: string }>;
}) {
    const resolvedParams = await params;
    const deviceId = Number(resolvedParams.deviceId);
    const sensorId = Number(resolvedParams.sensorId);
    await getAuthSession();

    return (
        <SensorDetailView
            sensorId={sensorId}
            deviceId={deviceId}
        />
    );
}
