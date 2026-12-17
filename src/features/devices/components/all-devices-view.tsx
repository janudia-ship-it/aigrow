"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
    Search,
    RotateCcw,
    Cpu,
    Sprout,
    Wifi,
    WifiOff,
    HelpCircle,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Loader2,
    Plus,
} from "lucide-react";
import { useAllDevices } from "../hooks/use-all-devices";
import { DEVICE_TYPES } from "../types/device";
import { getAllFarmsClient } from "@/features/farms/services/farm-service";
import type { Farm } from "@/features/farms/types/farm.types";
import AddDeviceModal from "./add-device-modal";
import { Skeleton } from "@/components/ui/skeleton";

const statusConfig: Record<
    string,
    { icon: typeof Wifi; label: string; className: string }
> = {
    Online: {
        icon: Wifi,
        label: "Online",
        className:
            "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]",
    },
    Offline: {
        icon: WifiOff,
        label: "Offline",
        className:
            "bg-[#FDE2E2] text-[#991B1B] dark:bg-[#3D1414] dark:text-[#FCA5A5]",
    },
    NeverConnected: {
        icon: HelpCircle,
        label: "Never Connected",
        className:
            "bg-[#E2E8F0] text-[#475569] dark:bg-[#2D3748] dark:text-[#CBD5E1]",
    },
};

function formatLastSeen(dateStr: string | null): string {
    if (!dateStr) return "Never";
    try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return dateStr;
    }
}

export default function AllDevicesView() {
    const {
        devices,
        page,
        pageSize,
        totalCount,
        totalPages,
        search,
        farmId,
        deviceType,
        loading,
        error,
        setPage,
        setSearch,
        setFarmId,
        setDeviceType,
        resetFilters,
        refetch,
    } = useAllDevices(20);

    const [farms, setFarms] = useState<Farm[]>([]);
    const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);

    useEffect(() => {
        getAllFarmsClient({ page: 1, pageSize: 100 })
            .then((res) => setFarms(res.items || []))
            .catch(() => setFarms([]));
    }, []);

    return (
        <div className="space-y-5">
            {/* Top Filter Bar */}
            <div className="flex flex-wrap items-center gap-2.5">
                {/* Search Input */}
                <div className="relative flex-1 min-w-[230px] max-w-sm">
                    <Search
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                    />
                    <input
                        type="text"
                        maxLength={100}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by device name or MAC address"
                        className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-9 pr-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--text-hint)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors"
                    />
                </div>

                {/* Farm Filter */}
                <div className="relative min-w-[165px]">
                    <Sprout
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                    />
                    <select
                        value={farmId ? String(farmId) : ""}
                        onChange={(e) =>
                            setFarmId(e.target.value ? Number(e.target.value) : undefined)
                        }
                        aria-label="Filter by farm"
                        className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                    >
                        <option value="">All Farms</option>
                        {farms.map((f) => (
                            <option key={f.id} value={String(f.id)}>
                                {f.name}
                            </option>
                        ))}
                    </select>
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] text-xs">
                        ▾
                    </span>
                </div>

                {/* Device Type Filter */}
                <div className="relative min-w-[165px]">
                    <Cpu
                        size={15}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                    />
                    <select
                        value={deviceType}
                        onChange={(e) => setDeviceType(e.target.value)}
                        aria-label="Filter by device type"
                        className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                    >
                        <option value="">Device Type</option>
                        {DEVICE_TYPES.map((dt) => (
                            <option key={dt.value} value={dt.value}>
                                {dt.label}
                            </option>
                        ))}
                    </select>
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] text-xs">
                        ▾
                    </span>
                </div>

                {/* Reset Button */}
                <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                    <RotateCcw size={14} className="text-[var(--text-hint)]" />
                    <span>Reset</span>
                </button>

                {/* Add Device Button */}
                {farms.length > 0 && (
                    <button
                        type="button"
                        onClick={() => setIsAddDeviceOpen(true)}
                        className="ml-auto inline-flex h-10 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-4 text-sm font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        Add Device
                    </button>
                )}
            </div>

            {farms.length > 0 && (
                <AddDeviceModal
                    farmId={farmId || farms[0].id}
                    isOpen={isAddDeviceOpen}
                    onClose={() => setIsAddDeviceOpen(false)}
                    onDeviceCreated={() => {
                        resetFilters();
                        void refetch();
                    }}
                />
            )}

            {/* Error State */}
            {error && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-4 flex items-center gap-3 text-sm text-red-600 dark:text-red-400">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Table Container */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] overflow-hidden">
                {/* Table Header */}
                <div className="hidden md:grid md:grid-cols-12 items-center bg-[var(--surface-muted)] border-b border-[var(--border)] px-5 py-3 text-xs font-semibold text-[var(--text-hint)] uppercase tracking-wider">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-3">Device</div>
                    <div className="col-span-3">Farm / Location</div>
                    <div className="col-span-2">Device Type</div>
                    <div className="col-span-1">Status</div>
                    <div className="col-span-2 text-right">Last Seen</div>
                </div>

                {/* Loading / Empty / Rows */}
                {loading ? (
                    <div className="divide-y divide-[var(--border)]">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                                    <div className="space-y-1.5 flex-1 max-w-[240px]">
                                        <Skeleton className="h-4 w-40" />
                                        <Skeleton className="h-3 w-28" />
                                    </div>
                                </div>
                                <Skeleton className="hidden sm:block h-4 w-24" />
                                <Skeleton className="hidden md:block h-4 w-28" />
                                <Skeleton className="h-5 w-16 rounded-full shrink-0" />
                                <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                            </div>
                        ))}
                    </div>
                ) : devices.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                        <Cpu size={26} className="mx-auto text-[var(--text-hint)]" />
                        <p className="text-sm font-medium text-[var(--foreground)]">
                            No devices found.
                        </p>
                        <p className="text-xs text-[var(--text-hint)]">
                            Try adjusting your search or filter criteria.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[var(--border)]">
                        {devices.map((device, index) => {
                            const rowNumber = (page - 1) * pageSize + index + 1;
                            const statusInfo =
                                statusConfig[device.status] ?? statusConfig.NeverConnected;
                            const StatusIcon = statusInfo.icon;

                            const locationParts = [
                                device.assignment?.farmName,
                                device.assignment?.zoneName,
                                device.assignment?.blockName,
                            ].filter(Boolean);

                            return (
                                <Link
                                    key={device.id}
                                    href={`/all-devices/${device.id}`}
                                    className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0 px-4 md:px-5 py-3.5 hover:bg-[var(--surface-muted)]/60 transition-colors text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                                >
                                    {/* # */}
                                    <div className="md:col-span-1 flex md:justify-center items-center justify-between">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">#</span>
                                        <span className="font-mono text-xs text-[var(--text-hint)]">
                                            {rowNumber}
                                        </span>
                                    </div>

                                    {/* Device Name & MAC */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Device
                                        </span>
                                        <div className="text-right md:text-left min-w-0 max-w-full">
                                            <p className="font-medium text-[var(--foreground)] truncate">
                                                {device.name}
                                            </p>
                                            <p className="text-[11px] font-mono text-[var(--text-hint)] truncate">
                                                {device.macAddress}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Farm / Location */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Farm / Location
                                        </span>
                                        <span
                                            className="text-[var(--text-hint)] truncate max-w-full text-xs sm:text-sm"
                                            title={locationParts.join(" › ")}
                                        >
                                            {locationParts.length > 0 ? locationParts.join(" › ") : "—"}
                                        </span>
                                    </div>

                                    {/* Device Type Badge */}
                                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Device Type
                                        </span>
                                        <span className="inline-flex items-center rounded-md bg-[var(--color-badge-role-bg)] dark:bg-[var(--color-badge-role-bg-dark)] text-[var(--color-badge-role-text)] dark:text-[var(--color-badge-role-text-dark)] px-2.5 py-0.5 text-xs font-medium">
                                            {device.deviceType}
                                        </span>
                                    </div>

                                    {/* Status Badge */}
                                    <div className="md:col-span-1 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Status
                                        </span>
                                        <span
                                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusInfo.className}`}
                                        >
                                            {statusInfo.label}
                                        </span>
                                    </div>

                                {/* Last Seen */}
                                <div className="md:col-span-2 flex md:justify-end items-center justify-between">
                                    <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                        Last Seen
                                    </span>
                                    <span className="text-xs font-mono text-[var(--text-hint)]">
                                        {formatLastSeen(device.lastSeenAt)}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
            </div>

            {/* Pagination Footer */}
            {!loading && totalCount > 0 && (
                <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-hint)]">
                    <span>
                        Showing page{" "}
                        <strong className="text-[var(--foreground)]">{page}</strong> of{" "}
                        <strong className="text-[var(--foreground)]">{totalPages}</strong> (
                        {totalCount} {totalCount === 1 ? "device" : "devices"})
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={14} />
                            <span>Prev</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            disabled={page >= totalPages}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <span>Next</span>
                            <ChevronRight size={14} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
