"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
    getDeviceProcessTanks,
    getAdminDeviceProcessTanks,
} from "../services/device-service";
import type {
    FertigatorProcessTank,
    FertigatorProcessTankSummary,
} from "../types/device";

export function useProcessTanks(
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
    } = useQuery<(FertigatorProcessTankSummary | FertigatorProcessTank)[]>({
        queryKey: queryKeys.devices.processTanks(deviceId, isAdmin),
        queryFn: () =>
            isAdmin
                ? getAdminDeviceProcessTanks(deviceId as number)
                : getDeviceProcessTanks(deviceId as number),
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
