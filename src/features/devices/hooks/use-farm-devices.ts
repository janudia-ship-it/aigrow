"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getFarmDevices } from "../services/device-service";
import type { DeviceSummary } from "../types/device";

export function useFarmDevices(farmId: number | null) {
    const {
        data: devices = [] as DeviceSummary[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.byFarm(farmId),
        queryFn: () => getFarmDevices(farmId as number),
        enabled: farmId !== null,
    });

    return {
        devices,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
