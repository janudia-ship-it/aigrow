"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { getFertigationSchedules } from "../services/device-service";
import type { FertigationSchedule } from "../types/device";

export function useFertigationSchedules(feedIds: number[], isFertigator: boolean) {
    const [schedulesByFeed, setSchedulesByFeed] = useState<
        Record<number, FertigationSchedule[]>
    >({});
    const [loading, setLoading] = useState(false);

    const feedIdsKey = useMemo(() => feedIds.join(","), [feedIds]);

    const fetchAll = useCallback(async () => {
        if (!isFertigator || feedIds.length === 0) {
            setSchedulesByFeed({});
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const entries = await Promise.all(
                feedIds.map(async (id) => {
                    try {
                        const list = await getFertigationSchedules(id);
                        return [id, list] as const;
                    } catch {
                        return [id, []] as const;
                    }
                })
            );
            setSchedulesByFeed(Object.fromEntries(entries));
        } finally {
            setLoading(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [feedIdsKey, isFertigator]);

    const refetchFeed = useCallback(async (feedId: number) => {
        try {
            const list = await getFertigationSchedules(feedId);
            setSchedulesByFeed((prev) => ({ ...prev, [feedId]: list }));
        } catch {
            // ignore transient refetch error
        }
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    return {
        schedulesByFeed,
        loading,
        refetchAll: fetchAll,
        refetchFeed,
    };
}
