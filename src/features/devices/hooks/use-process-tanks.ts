"use client";

import { useEffect, useState, useCallback } from "react";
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
    const [tanks, setTanks] = useState<
        (FertigatorProcessTankSummary | FertigatorProcessTank)[]
    >([]);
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
                ? await getAdminDeviceProcessTanks(deviceId)
                : await getDeviceProcessTanks(deviceId);
            setTanks(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load process tanks"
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
