"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
    getDeviceFertilizerTanks,
    getAdminDeviceFertilizerTanks,
} from "../services/device-service";
import type { FertilizerTank, FertilizerTankSummary } from "../types/device";

export function useFertilizerTanks(
    deviceId: number | null,
    isFertigator: boolean,
    isAdmin: boolean = false
) {
    const isEnabled =
        isFertigator && deviceId !== null && !isNaN(deviceId) && deviceId > 0;

    const {
        data: tanks = [],
        isLoading: loading,
        error,
        refetch: queryRefetch,
    } = useQuery<(FertilizerTankSummary | FertilizerTank)[]>({
        queryKey: queryKeys.devices.fertilizerTanks(deviceId, isAdmin),
        queryFn: () =>
            isAdmin
                ? getAdminDeviceFertilizerTanks(deviceId as number)
                : getDeviceFertilizerTanks(deviceId as number),
        enabled: isEnabled,
    });

    const refetch = useCallback(() => {
        void queryRefetch();
    }, [queryRefetch]);

    return {
        tanks,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
