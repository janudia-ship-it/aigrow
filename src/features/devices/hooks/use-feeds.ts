"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import {
    getDeviceFeeds,
    getAdminDeviceFeeds,
} from "../services/device-service";
import type { FertigatorFeed, FertigatorFeedSummary } from "../types/device";

export function useFeeds(
    deviceId: number | null,
    isFertigator: boolean,
    isAdmin: boolean = false
) {
    const isEnabled =
        isFertigator && deviceId !== null && !isNaN(deviceId) && deviceId > 0;

    const {
        data: feeds = [],
        isLoading: loading,
        error,
        refetch: queryRefetch,
    } = useQuery<(FertigatorFeedSummary | FertigatorFeed)[]>({
        queryKey: queryKeys.devices.feeds(deviceId, isAdmin),
        queryFn: () =>
            isAdmin
                ? getAdminDeviceFeeds(deviceId as number)
                : getDeviceFeeds(deviceId as number),
        enabled: isEnabled,
    });

    const refetch = useCallback(() => {
        void queryRefetch();
    }, [queryRefetch]);

    return {
        feeds,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
