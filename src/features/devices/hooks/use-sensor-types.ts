"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getSensorTypes } from "../services/device-service";
import type { SensorType } from "../types/device";

export function useSensorTypes(sensorType?: string) {
    const {
        data: sensorTypes = [] as SensorType[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.sensorTypes(sensorType),
        queryFn: async () => {
            const data = await getSensorTypes(sensorType);
            return Array.isArray(data) ? data : [];
        },
        staleTime: 10 * 60 * 1000,
    });

    // Map by lower-cased sensorType for fast, case-insensitive lookups
    const typeMap = useMemo(() => {
        const map = new Map<string, SensorType>();
        for (const st of sensorTypes) {
            if (st.sensorType) {
                map.set(st.sensorType.toLowerCase(), st);
            }
        }
        return map;
    }, [sensorTypes]);

    const getSensorType = useCallback(
        (typeKey: string | null | undefined): SensorType | undefined => {
            if (!typeKey) return undefined;
            return typeMap.get(typeKey.toLowerCase());
        },
        [typeMap]
    );

    return {
        sensorTypes,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
        getSensorType,
    };
}
