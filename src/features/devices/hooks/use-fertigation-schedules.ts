"use client";

import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getFertigationSchedules } from "../services/device-service";
import type { FertigationSchedule } from "../types/device";

export function useFertigationSchedules(feedIds: number[], isFertigator: boolean) {
    const queryClient = useQueryClient();
    const sortedFeedIds = useMemo(() => [...feedIds].sort((a, b) => a - b), [feedIds]);
    const isEnabled = isFertigator && sortedFeedIds.length > 0;

    const {
        data: schedulesByFeed = {},
        isLoading: loading,
        refetch: queryRefetchAll,
    } = useQuery<Record<number, FertigationSchedule[]>>({
        queryKey: queryKeys.devices.fertigationSchedules(sortedFeedIds),
        queryFn: async () => {
            const entries = await Promise.all(
                sortedFeedIds.map(async (id) => {
                    try {
                        const list = await getFertigationSchedules(id);
                        return [id, list] as const;
                    } catch {
                        return [id, []] as const;
                    }
                })
            );
            return Object.fromEntries(entries);
        },
        enabled: isEnabled,
    });

    const refetchAll = useCallback(() => {
        void queryRefetchAll();
    }, [queryRefetchAll]);

    const refetchFeed = useCallback(
        async (feedId: number) => {
            try {
                const list = await getFertigationSchedules(feedId);
                queryClient.setQueryData<Record<number, FertigationSchedule[]>>(
                    queryKeys.devices.fertigationSchedules(sortedFeedIds),
                    (prev) => ({ ...(prev ?? {}), [feedId]: list })
                );
            } catch {
                // ignore transient refetch error
            }
        },
        [queryClient, sortedFeedIds]
    );

    return {
        schedulesByFeed,
        loading,
        refetchAll,
        refetchFeed,
    };
}
