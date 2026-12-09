"use client";

import { useState, useEffect, useCallback } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getAllDevices } from "../services/device-service";
import type { AdminDevice } from "../types/device";

export function useAllDevices(initialPageSize = 20) {
    const [page, setPage] = useState<number>(1);
    const [pageSize] = useState<number>(initialPageSize);
    const [search, setSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");
    const [farmId, setFarmId] = useState<number | undefined>(undefined);
    const [deviceType, setDeviceType] = useState<string>("");

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading: loading, error, refetch } = useQuery({
        queryKey: queryKeys.devices.adminList({
            page,
            pageSize,
            search: debouncedSearch,
            farmId,
            deviceType,
        }),
        queryFn: () =>
            getAllDevices({
                page,
                pageSize,
                search: debouncedSearch,
                farmId,
                deviceType: deviceType || undefined,
            }),
        placeholderData: keepPreviousData,
    });

    const handleSetFarmId = useCallback((id: number | undefined) => {
        setFarmId(id);
        setPage(1);
    }, []);

    const handleSetDeviceType = useCallback((type: string) => {
        setDeviceType(type);
        setPage(1);
    }, []);

    const resetFilters = useCallback(() => {
        setSearch("");
        setDebouncedSearch("");
        setFarmId(undefined);
        setDeviceType("");
        setPage(1);
    }, []);

    const devices: AdminDevice[] = Array.isArray(data?.items) ? data.items : [];
    const totalCount = data?.totalCount ?? 0;
    const totalPages = Math.max(1, data?.totalPages ?? 1);

    return {
        devices,
        page,
        pageSize,
        totalCount,
        totalPages,
        search,
        farmId,
        deviceType,
        loading,
        error: error instanceof Error ? error.message : null,
        setPage,
        setSearch,
        setFarmId: handleSetFarmId,
        setDeviceType: handleSetDeviceType,
        resetFilters,
        refetch,
    };
}
