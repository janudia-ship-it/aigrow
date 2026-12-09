"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { FarmDetails } from "../types/farm.types";

async function fetchFarmDetails(
    farmId: number,
    signal?: AbortSignal
): Promise<FarmDetails> {
    const response = await fetch(`/api/farms/${farmId}`, {
        method: "GET",
        cache: "no-store",
        signal,
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(
            result.errorMessage || "Failed to retrieve farm details"
        );
    }

    return result.data;
}

export function useFarmById(farmId: number | null) {
    const {
        data: farmDetails = null,
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.farms.detail(farmId),
        queryFn: ({ signal }) => fetchFarmDetails(farmId as number, signal),
        enabled: farmId !== null,
    });

    return {
        farmDetails,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
