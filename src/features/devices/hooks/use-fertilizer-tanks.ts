"use client";

import { useEffect, useState, useCallback } from "react";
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
    const [tanks, setTanks] = useState<(FertilizerTankSummary | FertilizerTank)[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchTanks = useCallback(async () => {
        if (!isFertigator || deviceId === null || isNaN(deviceId) || deviceId <= 0) {
            setTanks([]);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = isAdmin
                ? await getAdminDeviceFertilizerTanks(deviceId)
                : await getDeviceFertilizerTanks(deviceId);
            setTanks(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load fertilizer tanks"
            );
            setTanks([]);
        } finally {
            setLoading(false);
        }
    }, [deviceId, isFertigator, isAdmin]);

    useEffect(() => {
        fetchTanks();
    }, [fetchTanks]);

    return {
        tanks,
        loading,
        error,
        refetch: fetchTanks,
    };
}
