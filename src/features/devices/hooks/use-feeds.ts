"use client";

import { useEffect, useState, useCallback } from "react";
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
    const [feeds, setFeeds] = useState<(FertigatorFeedSummary | FertigatorFeed)[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchFeeds = useCallback(async () => {
        if (!isFertigator || deviceId === null || isNaN(deviceId) || deviceId <= 0) {
            setFeeds([]);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = isAdmin
                ? await getAdminDeviceFeeds(deviceId)
                : await getDeviceFeeds(deviceId);
            setFeeds(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load feeds"
            );
            setFeeds([]);
        } finally {
            setLoading(false);
        }
    }, [deviceId, isFertigator, isAdmin]);

    useEffect(() => {
        fetchFeeds();
    }, [fetchFeeds]);

    return {
        feeds,
        loading,
        error,
        refetch: fetchFeeds,
    };
}
