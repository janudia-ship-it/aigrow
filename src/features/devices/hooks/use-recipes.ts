"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getDeviceRecipes } from "../services/device-service";
import type { FertigationRecipe } from "../types/device";

export function useRecipes(deviceId: number | null, isFertigator: boolean) {
    const isEnabled =
        isFertigator && deviceId !== null && !isNaN(deviceId) && deviceId > 0;

    const {
        data: recipes = [] as FertigationRecipe[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.recipes(deviceId),
        queryFn: () => getDeviceRecipes(deviceId as number),
        enabled: isEnabled,
    });

    return {
        recipes,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
