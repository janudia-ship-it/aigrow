"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import type { Farm } from "../types/farm.types";

async function fetchFarms(): Promise<Farm[]> {
    const response = await fetch("/api/farms", {
        method: "GET",
        cache: "no-store",
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
        throw new Error(result.errorMessage || "Failed to load farms");
    }

    return result.data || [];
}

export function useFarms() {
    const {
        data: farms = [],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.farms.list(),
        queryFn: fetchFarms,
    });

    return {
        farms,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
