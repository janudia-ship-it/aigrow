"use client";

import { useEffect, useState, useCallback } from "react";
import { getAdminFeedIrrigations } from "../services/device-service";
import type { FeedIrrigation } from "../types/device";

export function useFeedIrrigations(
    deviceId: number | null,
    isFertigator: boolean,
    isAdmin: boolean = false
) {
    const [irrigations, setIrrigations] = useState<FeedIrrigation[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchIrrigations = useCallback(async () => {
        if (
            !isFertigator ||
            !isAdmin ||
            deviceId === null ||
            isNaN(deviceId) ||
            deviceId <= 0
        ) {
            setIrrigations([]);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = await getAdminFeedIrrigations(deviceId);
            setIrrigations(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load feed irrigations"
            );
            setIrrigations([]);
        } finally {
            setLoading(false);
        }
    }, [deviceId, isFertigator, isAdmin]);

    useEffect(() => {
        fetchIrrigations();
    }, [fetchIrrigations]);

    return {
        irrigations,
        loading,
        error,
        refetch: fetchIrrigations,
    };
}
