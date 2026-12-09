"use client";

import { useState, useRef, useEffect } from "react";
import {
    Search,
    RotateCcw,
    ChevronLeft,
    ChevronRight,
    AlertCircle,
    Users,
    UserCog,
    MoreVertical,
    Eye,
    ArrowLeft,
    ShieldCheck,
    Mail,
    CheckCircle2,
    XCircle,
} from "lucide-react";
import { useAllUsers } from "../hooks/use-all-users";
import UserCard from "./user-card";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserDetails } from "../types/user.types";
import type { UserProfile } from "@/features/auth/types/auth.types";

interface AllUsersViewProps {
    currentUser?: UserProfile | null;
}

function RoleBadge({ role }: { role: string }) {
    const r = role?.toLowerCase();
    if (r === "superadmin") {
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--color-primary)] text-white dark:bg-[var(--color-primary-teal-medium)]">
                SuperAdmin
            </span>
        );
    }
    if (r === "admin") {
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--color-primary)] text-white dark:bg-[var(--color-primary-teal-medium)]">
                Admin
            </span>
        );
    }
    return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--foreground)]">
            {role || "Farmer"}
        </span>
    );
}

export default function AllUsersView({ currentUser }: AllUsersViewProps) {
    const {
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
        error,
        setPage,
        setSearch,
        setRole,
        setIsActive,
        setIsEmailVerified,
        resetFilters,
        refetch,
    } = useAllUsers(20);

    const [openMenuId, setOpenMenuId] = useState<number | null>(null);
    const [viewingUser, setViewingUser] = useState<UserDetails | null>(null);
    const menuContainerRef = useRef<HTMLDivElement | null>(null);

    // Close action menu when clicking outside or pressing Escape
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

    const activeFilterValue = isActive === undefined ? "" : String(isActive);
    const emailVerifiedFilterValue = isEmailVerified === undefined ? "" : String(isEmailVerified);

    const handleActiveFilterChange = (val: string) => {
        if (val === "true") setIsActive(true);
        else if (val === "false") setIsActive(false);
        else setIsActive(undefined);
    };

    const handleVerifiedFilterChange = (val: string) => {
        if (val === "true") setIsEmailVerified(true);
        else if (val === "false") setIsEmailVerified(false);
        else setIsEmailVerified(undefined);
    };

    const hasFilters = !!(search || role || isActive !== undefined || isEmailVerified !== undefined);

    // Detailed user view matching FarmCard in AllFarmsView
    if (viewingUser) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setViewingUser(null)}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#004C4B] dark:text-[#00E5A3] hover:underline cursor-pointer"
                    >
                        <ArrowLeft size={16} />
                        <span>Back to All Users</span>
                    </button>
                    <span className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                        Viewing User:{" "}
                        <strong className="text-gray-800 dark:text-gray-200">
                            {viewingUser.firstName} {viewingUser.lastName}
                        </strong>
                    </span>
                </div>

                <UserCard user={viewingUser} />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Top Bar: Search, Role Filter, Status Filter, Email Verified Filter, and Reset */}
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
                            placeholder="Search by name, username or email"
                            className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-9 pr-3.5 text-sm text-[var(--foreground)] placeholder:text-[var(--text-hint)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors"
                        />
                    </div>

                    {/* Role Filter */}
                    <div className="relative min-w-[140px]">
                        <UserCog
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                        />
                        <select
                            value={role}
                            onChange={(e) => setRole(e.target.value)}
                            aria-label="Filter by role"
                            className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                        >
                            <option value="">All Roles</option>
                            <option value="SuperAdmin">SuperAdmin</option>
                            <option value="Admin">Admin</option>
                            <option value="Farmer">Farmer</option>
                        </select>
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] text-xs">
                            ▾
                        </span>
                    </div>

                    {/* Status Filter */}
                    <div className="relative min-w-[140px]">
                        <ShieldCheck
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                        />
                        <select
                            value={activeFilterValue}
                            onChange={(e) => handleActiveFilterChange(e.target.value)}
                            aria-label="Filter by status"
                            className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                        >
                            <option value="">All Status</option>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] text-xs">
                            ▾
                        </span>
                    </div>

                    {/* Email Verified Filter */}
                    <div className="relative min-w-[155px]">
                        <Mail
                            size={15}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] pointer-events-none"
                        />
                        <select
                            value={emailVerifiedFilterValue}
                            onChange={(e) => handleVerifiedFilterChange(e.target.value)}
                            aria-label="Filter by email verification"
                            className="w-full h-10 appearance-none rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-8 pr-8 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                        >
                            <option value="">All Email</option>
                            <option value="true">Verified</option>
                            <option value="false">Unverified</option>
                        </select>
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-hint)] text-xs">
                            ▾
                        </span>
                    </div>

                    {/* Reset Button */}
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                        >
                            <RotateCcw size={14} className="text-[var(--text-hint)]" />
                            <span>Reset</span>
                        </button>
                    )}
                </div>

                {/* Refresh button */}
                <div className="flex items-center justify-end shrink-0">
                    <button
                        type="button"
                        onClick={refetch}
                        disabled={loading}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                        title="Reload users"
                    >
                        <RotateCcw size={14} className={loading ? "animate-spin" : ""} />
                        <span>Refresh</span>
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
                    <div className="col-span-3">User Details</div>
                    <div className="col-span-3">Email</div>
                    <div className="col-span-2">Role</div>
                    <div className="col-span-2">Status</div>
                    <div className="col-span-1 text-right">Action</div>
                </div>

                {/* Loading State */}
                {loading ? (
                    <div className="divide-y divide-[var(--border)]">
                        {Array.from({ length: 6 }).map((_, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-4 px-4 py-3.5">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <Skeleton className="h-9 w-9 rounded-full shrink-0" />
                                    <div className="space-y-1.5 flex-1 max-w-[240px]">
                                        <Skeleton className="h-4 w-36" />
                                        <Skeleton className="h-3 w-44" />
                                    </div>
                                </div>
                                <Skeleton className="hidden sm:block h-5 w-20 rounded-full" />
                                <Skeleton className="hidden md:block h-5 w-16 rounded-full" />
                                <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
                            </div>
                        ))}
                    </div>
                ) : users.length === 0 ? (
                    <div className="py-12 text-center space-y-2">
                        <Users size={26} className="mx-auto text-[var(--text-hint)]" />
                        <p className="text-sm font-medium text-[var(--foreground)]">
                            {hasFilters ? "No users match your filters." : "No users found."}
                        </p>
                        {hasFilters && (
                            <button
                                type="button"
                                onClick={resetFilters}
                                className="text-xs text-[var(--text-heading)] underline cursor-pointer hover:opacity-80 transition"
                            >
                                Clear filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="divide-y divide-[var(--border)]">
                        {users.map((user, index) => {
                            const rowNumber = (page - 1) * pageSize + index + 1;
                            const isMenuOpen = openMenuId === user.id;

                            return (
                                <div
                                    key={user.id}
                                    className="relative grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0 px-4 md:px-5 py-3.5 hover:bg-[var(--surface-muted)]/60 transition-colors text-sm"
                                >
                                    {/* # */}
                                    <div className="md:col-span-1 flex md:justify-center items-center justify-between">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">#</span>
                                        <span className="font-mono text-xs text-[var(--text-hint)]">
                                            {rowNumber}
                                        </span>
                                    </div>

                                    {/* User Details */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            User Details
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setViewingUser(user)}
                                            className="flex items-center gap-2.5 font-medium text-[var(--foreground)] hover:text-[var(--text-heading)] hover:underline truncate max-w-full cursor-pointer text-left"
                                        >
                                            <div className="w-7 h-7 rounded-full bg-[var(--color-fertigating-bg-light)] dark:bg-[var(--color-fertigating-bg-dark)] text-[var(--text-heading)] flex items-center justify-center font-semibold text-xs shrink-0 overflow-hidden">
                                                {user.profilePictureUrl ? (
                                                    // eslint-disable-next-line @next/next/no-img-element
                                                    <img
                                                        src={user.profilePictureUrl}
                                                        alt={user.firstName}
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    user.firstName?.[0]?.toUpperCase() || user.userName?.[0]?.toUpperCase() || "U"
                                                )}
                                            </div>
                                            <div className="truncate">
                                                <p className="truncate font-medium text-[var(--foreground)]">
                                                    {user.firstName} {user.lastName}
                                                </p>
                                                <p className="text-[11px] font-mono text-[var(--text-hint)] font-normal truncate">
                                                    @{user.userName}
                                                </p>
                                            </div>
                                        </button>
                                    </div>

                                    {/* Email */}
                                    <div className="md:col-span-3 flex items-center justify-between md:justify-start min-w-0 pr-2">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Email
                                        </span>
                                        <span
                                            className="text-[var(--text-hint)] truncate max-w-full"
                                            title={user.email}
                                        >
                                            {user.email}
                                        </span>
                                    </div>

                                    {/* Role */}
                                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Role
                                        </span>
                                        <RoleBadge role={user.role} />
                                    </div>

                                    {/* Status */}
                                    <div className="md:col-span-2 flex items-center justify-between md:justify-start">
                                        <span className="md:hidden text-xs font-medium text-[var(--text-hint)]">
                                            Status
                                        </span>
                                        <span
                                            className={`inline-flex items-center justify-center rounded-md px-2.5 py-0.5 text-xs font-medium border ${
                                                user.isActive
                                                    ? "bg-[var(--color-badge-active-bg)] dark:bg-[var(--color-badge-active-bg-dark)] border-transparent text-[var(--color-badge-active-text)] dark:text-[var(--color-badge-active-text-dark)]"
                                                    : "bg-[var(--surface-muted)] border-[var(--border)] text-[var(--text-hint)]"
                                            }`}
                                        >
                                            {user.isActive ? "Active" : "Inactive"}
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
                                                    prev === user.id ? null : user.id
                                                )
                                            }
                                            aria-label={`Actions for ${user.firstName}`}
                                            aria-expanded={isMenuOpen}
                                            aria-haspopup="menu"
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                                        >
                                            <MoreVertical size={15} />
                                        </button>

                                        {isMenuOpen && (
                                            <div
                                                role="menu"
                                                aria-label={`Actions for ${user.firstName}`}
                                                className="absolute right-0 top-full mt-1 w-44 rounded-xl bg-[var(--surface)] border border-[var(--card-border)] shadow-lg py-1.5 z-30"
                                            >
                                                <button
                                                    type="button"
                                                    role="menuitem"
                                                    onClick={() => {
                                                        setOpenMenuId(null);
                                                        setViewingUser(user);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors text-left cursor-pointer"
                                                >
                                                    <Eye size={13} />
                                                    <span>View User Details</span>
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
                        {totalCount === 1 ? "user" : "users"})
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setPage(Math.max(1, page - 1))}
                            disabled={page <= 1}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={14} />
                            <span>Prev</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setPage(Math.min(totalPages, page + 1))}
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
