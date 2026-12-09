"use client";

import { useState, useEffect, useCallback } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getAllFarmsClient } from "../services/farm-service";
import type { Farm } from "../types/farm.types";

export function useAllFarms(initialPageSize = 20) {
    const [page, setPage] = useState<number>(1);
    const [pageSize] = useState<number>(initialPageSize);
    const [search, setSearch] = useState<string>("");
    const [debouncedSearch, setDebouncedSearch] = useState<string>("");

    // Debounce search input
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    const { data, isLoading: loading, error, refetch } = useQuery({
        queryKey: queryKeys.farms.adminList({
            page,
            pageSize,
            search: debouncedSearch,
        }),
        queryFn: () =>
            getAllFarmsClient({
                page,
                pageSize,
                search: debouncedSearch,
            }),
        placeholderData: keepPreviousData,
    });

    const resetFilters = useCallback(() => {
        setSearch("");
        setDebouncedSearch("");
        setPage(1);
    }, []);

    const farms: Farm[] = Array.isArray(data?.items) ? data.items : [];
    const totalCount = data?.totalCount ?? 0;
    const totalPages = Math.max(1, data?.totalPages ?? 1);

    return {
        farms,
        page,
        pageSize,
        totalCount,
        totalPages,
        search,
        loading,
        error: error instanceof Error ? error.message : null,
        setPage,
        setSearch,
        resetFilters,
        refetch,
    };
}
