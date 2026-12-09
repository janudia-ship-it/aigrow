"use client";

import { useState, useCallback } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getAllUsers } from "../services/user-service";
import type { UserDetails } from "../types/user.types";

export function useAllUsers(defaultPageSize = 20) {
    const [page, setPage] = useState(1);
    const [pageSize] = useState(defaultPageSize);
    const [search, setSearch] = useState("");
    const [role, setRole] = useState("");
    const [isActive, setIsActive] = useState<boolean | undefined>(undefined);
    const [isEmailVerified, setIsEmailVerified] = useState<boolean | undefined>(undefined);

    const { data, isLoading: loading, error, refetch: queryRefetch } = useQuery({
        queryKey: queryKeys.users.adminList({
            page,
            pageSize,
            search,
            role,
            isActive,
            isEmailVerified,
        }),
        queryFn: () =>
            getAllUsers({
                page,
                pageSize,
                search,
                role,
                isActive,
                isEmailVerified,
            }),
        placeholderData: keepPreviousData,
    });

    const handleSearchChange = (val: string) => {
        setSearch(val);
        setPage(1);
    };

    const handleRoleChange = (val: string) => {
        setRole(val);
        setPage(1);
    };

    const handleActiveChange = (val: boolean | undefined) => {
        setIsActive(val);
        setPage(1);
    };

    const handleEmailVerifiedChange = (val: boolean | undefined) => {
        setIsEmailVerified(val);
        setPage(1);
    };

    const resetFilters = () => {
        setSearch("");
        setRole("");
        setIsActive(undefined);
        setIsEmailVerified(undefined);
        setPage(1);
    };

    const users: UserDetails[] = data?.items ?? [];
    const totalCount = data?.totalCount ?? 0;
    const totalPages = data?.totalPages ?? 1;

    const refetch = useCallback(() => {
        void queryRefetch();
    }, [queryRefetch]);

    return {
        users,
        page,
        pageSize,
        totalCount,
        totalPages,
        search,
        role,
        isActive,
        isEmailVerified,
        loading,
        error: error instanceof Error ? error.message : null,
        setPage,
        setSearch: handleSearchChange,
        setRole: handleRoleChange,
        setIsActive: handleActiveChange,
        setIsEmailVerified: handleEmailVerifiedChange,
        resetFilters,
        refetch,
    };
}
