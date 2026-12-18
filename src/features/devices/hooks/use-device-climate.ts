"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getDeviceClimate } from "../services/device-service";
import type { ClimateOverview } from "../types/device";

export function useDeviceClimate(
    deviceId: number | null,
    isClimateDevice: boolean
) {
    const isEnabled =
        isClimateDevice &&
        deviceId !== null &&
        !isNaN(deviceId) &&
        deviceId > 0;

    const {
        data: climate = null,
        isLoading: loading,
        error,
        refetch: queryRefetch,
    } = useQuery<ClimateOverview>({
        queryKey: queryKeys.devices.climate(deviceId),
        queryFn: () => getDeviceClimate(deviceId as number),
        enabled: isEnabled,
    });

    const refetch = useCallback(() => {
        void queryRefetch();
    }, [queryRefetch]);

    return {
        climate,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
