"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getAdminFeedIrrigations } from "../services/device-service";
import type { FeedIrrigation } from "../types/device";

export function useFeedIrrigations(
    deviceId: number | null,
    isFertigator: boolean,
    isAdmin: boolean = false
) {
    const isEnabled =
        isFertigator &&
        isAdmin &&
        deviceId !== null &&
        !isNaN(deviceId) &&
        deviceId > 0;

    const {
        data: irrigations = [] as FeedIrrigation[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.feedIrrigations(deviceId, isAdmin),
        queryFn: () => getAdminFeedIrrigations(deviceId as number),
        enabled: isEnabled,
    });

    return {
        irrigations,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
