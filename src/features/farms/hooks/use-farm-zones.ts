"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getFarmZones } from "../services/zone-service";
import type { Zone } from "../types/zone.types";

export function useFarmZones(farmId: number | null) {
    const {
        data: zones = [] as Zone[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.farms.zones(farmId),
        queryFn: () => getFarmZones(farmId as number),
        enabled: Boolean(farmId),
    });

    return {
        zones,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
