"use client";

import { useCallback } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getDeviceClimateReadings } from "../services/device-service";
import type { ClimateReadings } from "../types/device";

export function useDeviceClimateReadings(
    deviceId: number | null,
    isClimateDevice: boolean,
    from: string,
    to: string,
    sensorType?: string
) {
    const isEnabled =
        isClimateDevice &&
        deviceId !== null &&
        !isNaN(deviceId) &&
        deviceId > 0 &&
        Boolean(from) &&
        Boolean(to);

    const {
        data: readings = null,
        isLoading: loading,
        isFetching,
        error,
        refetch: queryRefetch,
    } = useQuery<ClimateReadings>({
        queryKey: queryKeys.devices.climateReadings(deviceId, {
            from,
            to,
            sensorType,
        }),
        queryFn: () =>
            getDeviceClimateReadings(deviceId as number, from, to, sensorType),
        enabled: isEnabled,
        placeholderData: keepPreviousData,
    });

    const refetch = useCallback(() => {
        void queryRefetch();
    }, [queryRefetch]);

    return {
        readings,
        loading,
        isFetching,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
