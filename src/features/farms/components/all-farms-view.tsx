"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    Search,
    MapPin,
    RotateCcw,
    Plus,
    MoreVertical,
    Pencil,
    Trash2,
    Eye,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Sprout,
    ArrowLeft,
} from "lucide-react";
import { useAllFarms } from "../hooks/use-all-farms";
import AddFarmModal from "./add-farm-modal";
import EditFarmModal from "./edit-farm-modal";
import DeleteFarmModal from "./delete-farm-modal";
import FarmCard from "./farm-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Farm } from "../types/farm.types";
import type { UserProfile } from "@/features/auth/types/auth.types";

interface AllFarmsViewProps {
    currentUser?: UserProfile | null;
}

export default function AllFarmsView({ currentUser }: AllFarmsViewProps) {
    const router = useRouter();
    const {
        farms,
        page,
        pageSize,
        totalCount,
        totalPages,
        search,
        loading,
        error,
        setPage,
        setSearch,
        resetFilters,
        refetch,
    } = useAllFarms(20);

    const [selectedLocation, setSelectedLocation] = useState<string>("");
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingFarm, setEditingFarm] = useState<Farm | null>(null);
    const [deletingFarm, setDeletingFarm] = useState<Farm | null>(null);
    const [viewingFarm, setViewingFarm] = useState<Farm | null>(null);

    const menuContainerRef = useRef<HTMLDivElement | null>(null);

    // Close row action menu when clicking outside or pressing Escape
    useEffect(() => {
        if (openMenuId === null) return;
        function handleClickOutside(e: MouseEvent) {
            if (
                menuContainerRef.current &&
                !menuContainerRef.current.contains(e.target as Node)
            ) {
                setOpenMenuId(null);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setOpenMenuId(null);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [openMenuId]);

    // Extract distinct locations from current farms for the location filter dropdown
    const locationOptions = useMemo(() => {
        const set = new Set<string>();
        for (const f of farms) {
            if (f.address && f.address.trim()) {
                set.add(f.address.trim());
            }
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [farms]);

    // Apply optional client-side location filter on top of API search
    const displayedFarms = useMemo(() => {
        if (!selectedLocation) return farms;
        return farms.filter(
            (f) => f.address?.trim().toLowerCase() === selectedLocation.toLowerCase()
        );
    }, [farms, selectedLocation]);

    const handleReset = () => {
        setSelectedLocation("");
        resetFilters();
    };

    if (viewingFarm) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setViewingFarm(null)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#004C4B] dark:text-[#00E5A3] hover:underline cursor-pointer"
                    >
                        <ArrowLeft size={16} />
                        <span>Back to All Farms</span>
                    </button>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        Viewing Farm:{" "}
                        <strong className="text-gray-800 dark:text-gray-200">
                            {viewingFarm.name}
                        </strong>
                    </span>
                </div>

                <FarmCard farm={viewingFarm} currentUser={currentUser} />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Top Bar: Search, Location Filter, Reset, and Add Farm Button */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 flex-1">
                    {/* Search Input */}
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                        <Search
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                        />
                        <input
                            type="text"
                            maxLength={100}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by farm name or location"
                            className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-9 pr-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--text-hint)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors"
                        />
                    </div>

                    {/* Location Filter */}
                    <div className="relative min-w-[165px]">
                        <MapPin
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                        />
                        <select
                            value={selectedLocation}
                            onChange={(e) => setSelectedLocation(e.target.value)}
                            aria-label="Filter by location"
                            className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                        >
                            <option value="">All Locations</option>
                            {locationOptions.map((loc) => (
                                <option key={loc} value={loc}>
                                    {loc}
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
                        onClick={handleReset}
                        className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                    >
                        <RotateCcw size={14} className="text-[var(--text-hint)]" />
                        <span>Reset</span>
                    </button>
                </div>

                {/* Add Farm Button */}
                <div className="flex items-center justify-end shrink-0">
                    <button
                        type="button"
                        onClick={() => setIsAddOpen(true)}
                        className="inline-flex h-10 items-center rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] px-4 text-sm font-medium text-white dark:text-[#001A1A] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                        Add Farm
                    </button>
                </div>
            </div>

            {/* Error State */}
            {error && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-4 flex items-center gap-3 text-sm text-red-600 dark:text-red-400">
                    <AlertCircle size={18} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {/* Table Container */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] overflow-visible">
                {/* Table Header */}
                <div className="hidden md:grid md:grid-cols-12 items-center bg-[var(--surface-muted)] border-b border-[var(--border)] px-5 py-3 text-xs font-semibold text-[var(--text-hint)] uppercase tracking-wider rounded-t-xl">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-3">Farm Details</div>
                    <div className="col-span-3">Location</div>
                    <div className="col-span-2">Total Area</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-1 text-right">Action</div>
                </div>

                {/* Loading State */}
                {loading ? (
                    <div className="divide-y divide-[var(--border)]">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                                    <div className="space-y-1.5 flex-1 max-w-[220px]">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                                <Skeleton className="hidden sm:block h-4 w-28" />
                                <Skeleton className="hidden md:block h-5 w-16 rounded-full" />
                                <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                            </div>
                        ))}
                    </div>
                ) : displayedFarms.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                        <Sprout size={26} className="mx-auto text-[var(--text-hint)]" />
                        <p className="text-sm font-medium text-[var(--foreground)]">
                            No farms found.
                        </p>
                        <p className="text-xs text-[var(--text-hint)]">
                            Try adjusting your search or add a new farm.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-[var(--border)]">
                        {displayedFarms.map((farm, index) => {
                            const rowNumber = (page - 1) * pageSize + index + 1;
                            const isMenuOpen = openMenuId === farm.id;

                            return (
                                <div
                                    key={farm.id}
                                    className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0 px-4 md:px-5 py-3.5 hover:bg-[var(--surface-muted)]/60 transition-colors text-sm"
                                >
                                    {/* # */}
                                    <div className="md:col-span-1 flex md:justify-center items-center justify-between">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">#</span>
                                        <span className="font-mono text-xs text-[var(--text-hint)]">
                                            {rowNumber}
                                        </span>
                                    </div>

                                    {/* Farm Details */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Farm Details
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => router.push(`/all-farms/${farm.id}`)}
                                            className="font-medium text-[var(--foreground)] hover:text-[var(--text-heading)] hover:underline truncate max-w-full cursor-pointer text-left"
                                        >
                                            {farm.name}
                                        </button>
                                    </div>

                                    {/* Location */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Location
                                        </span>
                                        <span
                                            className="text-[var(--text-hint)] truncate max-w-full"
                                            title={farm.address}
                                        >
                                            {farm.address || "—"}
                                        </span>
                                    </div>

                                    {/* Total Area */}
                                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Total Area
                                        </span>
                                        <span className="font-mono text-xs sm:text-sm font-medium text-[var(--text-heading)]">
                                            {farm.sizeAcre} Acres
                                        </span>
                                    </div>

                                    {/* Status */}
                                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Status
                                        </span>
                                        <span className="inline-flex items-center justify-center rounded-md bg-[var(--color-badge-active-bg)] dark:bg-[var(--color-badge-active-bg-dark)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-badge-active-text)] dark:text-[var(--color-badge-active-text-dark)]">
                                            Active
                                        </span>
                                    </div>

                                    {/* Action */}
                                    <div className="md:col-span-1 flex md:justify-end items-center justify-between">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Action
                                        </span>
                                        <div
                                            className="relative"
                                            ref={isMenuOpen ? menuContainerRef : null}
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setOpenMenuId((prev) =>
                                                        prev === farm.id ? null : farm.id
                                                    )
                                                }
                                                aria-label={`Actions for ${farm.name}`}
                                                aria-expanded={isMenuOpen}
                                                aria-haspopup="menu"
                                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                                            >
                                                <MoreVertical size={15} />
                                            </button>

                                        {isMenuOpen && (
                                            <div
                                                role="menu"
                                                aria-label={`Actions for ${farm.name}`}
                                                className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                            >
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        router.push(`/all-farms/${farm.id}`);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                >
                                                    <Eye size={13} />
                                                    <span>View Farm</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        setEditingFarm(farm);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                                >
                                                    <Pencil size={13} />
                                                    <span>Update Farm</span>
                                                </button>
                                                <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        setDeletingFarm(farm);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                >
                                                    <Trash2 size={13} />
                                                    <span>Delete Farm</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
            </div>

            {/* Pagination Footer */}
            {!loading && totalCount > 0 && (
                <div className="flex items-center justify-between pt-2 text-xs text-[var(--text-hint)]">
                    <span>
                        Showing page <strong className="text-[var(--foreground)]">{page}</strong> of{" "}
                        <strong className="text-[var(--foreground)]">{totalPages}</strong> ({totalCount}{" "}
                        {totalCount === 1 ? "farm" : "farms"})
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

            {/* Modals */}
            <AddFarmModal
                isOpen={isAddOpen}
                onClose={() => setIsAddOpen(false)}
                onFarmAdded={() => {
                    refetch();
                }}
            />

            <EditFarmModal
                farm={editingFarm}
                isOpen={!!editingFarm}
                onClose={() => setEditingFarm(null)}
                onFarmUpdated={() => {
                    refetch();
                    setEditingFarm(null);
                }}
            />

            <DeleteFarmModal
                farm={deletingFarm}
                isOpen={!!deletingFarm}
                onClose={() => setDeletingFarm(null)}
                onFarmDeleted={() => {
                    refetch();
                    setDeletingFarm(null);
                }}
            />
        </div>
    );
}
