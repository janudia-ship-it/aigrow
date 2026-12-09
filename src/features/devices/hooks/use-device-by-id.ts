"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getDeviceById, getAdminDeviceSetup } from "../services/device-service";
import type { DeviceDetails, AdminDeviceDetails } from "../types/device";

export function useDeviceById(
    deviceId: number | null,
    isAdmin: boolean = false
) {
    const isValidId = deviceId !== null && !isNaN(deviceId) && deviceId > 0;

    const {
        data: device = null as DeviceDetails | AdminDeviceDetails | null,
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.detail(deviceId, isAdmin),
        queryFn: () =>
            isAdmin
                ? getAdminDeviceSetup(deviceId as number)
                : getDeviceById(deviceId as number),
        enabled: isValidId,
    });

    return {
        device,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
