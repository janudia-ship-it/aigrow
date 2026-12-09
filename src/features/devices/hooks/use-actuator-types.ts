"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getActuatorTypes } from "../services/device-service";
import type { ActuatorType } from "../types/device";

export function useActuatorTypes(actuatorType?: string) {
    const {
        data: actuatorTypes = [] as ActuatorType[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.devices.actuatorTypes(actuatorType),
        queryFn: async () => {
            const data = await getActuatorTypes(actuatorType);
            return Array.isArray(data) ? data : [];
        },
        staleTime: 10 * 60 * 1000,
    });

    // Map by lower-cased actuatorType for fast, case-insensitive lookups
    const typeMap = useMemo(() => {
        const map = new Map<string, ActuatorType>();
        for (const at of actuatorTypes) {
            if (at.actuatorType) {
                map.set(at.actuatorType.toLowerCase(), at);
            }
        }
        return map;
    }, [actuatorTypes]);

    const getActuatorType = useCallback(
        (typeKey: string | null | undefined): ActuatorType | undefined => {
            if (!typeKey) return undefined;
            return typeMap.get(typeKey.toLowerCase());
        },
        [typeMap]
    );

    return {
        actuatorTypes,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
        getActuatorType,
    };
}
