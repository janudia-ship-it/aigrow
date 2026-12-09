"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
    getFertigationCycleById,
    getFertigationCycleReadings,
} from "../services/device-service";
import type {
    FertigationCycleDetails,
    FertigationCycleSeries,
} from "../types/device";

export function useFertigationCycleDetail(
    deviceId: number | null,
    cycleId: number | null
) {
    const isEnabled =
        deviceId !== null &&
        !isNaN(deviceId) &&
        deviceId > 0 &&
        cycleId !== null &&
        !isNaN(cycleId) &&
        cycleId > 0;

    const { data, isLoading: loading, error, refetch } = useQuery({
        queryKey: queryKeys.devices.fertigationCycleDetail(deviceId, cycleId),
        queryFn: async () => {
            const [cycleRes, readingsRes] = await Promise.all([
                getFertigationCycleById(deviceId as number, cycleId as number),
                getFertigationCycleReadings(deviceId as number, cycleId as number).catch(
                    () => null
                ),
            ]);
            return {
                cycle: cycleRes as FertigationCycleDetails,
                readings: readingsRes as FertigationCycleSeries[] | null,
            };
        },
        enabled: isEnabled,
    });

    return {
        cycle: data?.cycle ?? null,
        readings: data?.readings ?? null,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
