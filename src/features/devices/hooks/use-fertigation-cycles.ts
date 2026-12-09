"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getFertigatorTimeline } from "../services/device-service";
import type { GetFertigatorTimelineParams } from "../types/device";

export function useFertigationCycles(
    deviceId: number | null,
    params: GetFertigatorTimelineParams
) {
    const { from, to, feedId, page, pageSize } = params;
    const isEnabled =
        deviceId !== null && !isNaN(deviceId) && deviceId > 0 && Boolean(from) && Boolean(to);

    const {
        data = null,
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.fertigationCycles(deviceId, {
            from,
            to,
            feedId,
            page,
            pageSize,
        }),
        queryFn: () =>
            getFertigatorTimeline(deviceId as number, {
                from,
                to,
                feedId,
                page,
                pageSize,
            }),
        enabled: isEnabled,
        placeholderData: keepPreviousData,
    });

    return {
        data,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
