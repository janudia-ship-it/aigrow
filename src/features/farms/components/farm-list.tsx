"use client";

import { useState } from "react";
import { AlertCircle, Sprout, ChevronDown } from "lucide-react";
import { useFarms } from "../hooks/use-farms";
import FarmCard from "./farm-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserProfile } from "@/features/auth/types/auth.types";

interface FarmListProps {
    currentUser?: UserProfile | null;
}

export default function FarmList({ currentUser }: FarmListProps) {
    const { farms, loading, error } = useFarms();

    const [selectedFarm, setSelectedFarm] =
        useState<number | "">("");

    // Find selected farm
    const selectedFarmData = farms.find(
        (farm) => farm.id === selectedFarm
    );

    if (loading) {
        return (
            <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <Skeleton className="h-10 w-full sm:w-72 rounded-lg" />
                    <Skeleton className="h-5 w-28" />
                </div>
                <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-5 space-y-5">
                    <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-4 w-64" />
                        </div>
                        <Skeleton className="h-8 w-24 rounded-lg" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-20 rounded-xl" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div
                role="alert"
                className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-4 flex items-center gap-3 text-sm text-red-700 dark:text-red-300"
            >
                <AlertCircle size={18} className="shrink-0" />
                <span>{error}</span>
            </div>
        );
    }

    if (farms.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-[#0D0D0D] py-12 px-4 text-center space-y-2">
                <Sprout size={28} className="mx-auto text-gray-400" aria-hidden="true" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    No farms found.
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                    You do not have access to any farms yet.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Farm Dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                {/* <label
                    htmlFor="farm-selector"
                    className="text-sm font-medium text-[var(--foreground)]"
                >
                    Select Farm
                </label> */}
                <div className="relative w-full sm:w-64">
                    <select
                        id="farm-selector"
                        aria-label="Select a farm"
                        value={selectedFarm}
                        onChange={(e) =>
                            setSelectedFarm(
                                e.target.value === ""
                                    ? ""
                                    : Number(e.target.value)
                            )
                        }
                        className="w-full appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-3.5 pr-9 h-10 text-sm font-medium text-[var(--foreground)] focus-visible:outline-none focus-visible:border-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/20 dark:focus-visible:border-[var(--color-accent-mint)] dark:focus-visible:ring-[var(--color-accent-mint)]/20 transition-colors cursor-pointer"
                    >
                        <option value="">
                            Select a farm
                        </option>

                        {farms.map((farm) => (
                            <option
                                key={farm.id}
                                value={farm.id}
                            >
                                {farm.name}
                            </option>
                        ))}
                    </select>
                    <ChevronDown
                        size={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)]"
                    />
                </div>
            </div>

            {/* Selected Farm Card or Prompt */}
            {selectedFarmData ? (
                <FarmCard farm={selectedFarmData} currentUser={currentUser} />
            ) : (
                <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] py-12 px-4 text-center space-y-2">
                    <Sprout size={24} className="mx-auto text-[var(--text-heading)]" aria-hidden="true" />
                    <p className="text-sm font-medium text-[var(--foreground)]">
                        Choose a farm to view details
                    </p>
                    <p className="text-xs text-[var(--text-hint)]">
                        Select a farm from the dropdown above to inspect property facts, weather, zones, members, and devices.
                    </p>
                </div>
            )}
        </div>
    );
}
