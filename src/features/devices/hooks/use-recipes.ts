"use client";

import { useEffect, useState, useCallback } from "react";
import { getDeviceRecipes } from "../services/device-service";
import type { FertigationRecipe } from "../types/device";

export function useRecipes(deviceId: number | null, isFertigator: boolean) {
    const [recipes, setRecipes] = useState<FertigationRecipe[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchRecipes = useCallback(async () => {
        if (!isFertigator || deviceId === null || isNaN(deviceId) || deviceId <= 0) {
            setRecipes([]);
            setError(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const data = await getDeviceRecipes(deviceId);
            setRecipes(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Failed to load recipes"
            );
            setRecipes([]);
        } finally {
            setLoading(false);
        }
    }, [deviceId, isFertigator]);

    useEffect(() => {
        fetchRecipes();
    }, [fetchRecipes]);

    return {
        recipes,
        loading,
        error,
        refetch: fetchRecipes,
    };
}
