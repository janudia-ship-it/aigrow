"use client";

import { useQuery } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query-keys";
import { getFarmMembers } from "../services/member-service";
import type { FarmMember } from "../types/member.types";

export function useFarmMembers(farmId: number | null) {
    const {
        data: members = [] as FarmMember[],
        isLoading: loading,
        error,
        refetch,
    } = useQuery({
        queryKey: queryKeys.farms.members(farmId),
        queryFn: () => getFarmMembers(farmId as number),
        enabled: Boolean(farmId),
    });

    return {
        members,
        loading,
        error: error instanceof Error ? error.message : null,
        refetch,
    };
}
