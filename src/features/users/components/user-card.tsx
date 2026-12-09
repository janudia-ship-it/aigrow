"use client";

import type { UserDetails } from "../types/user.types";

interface UserCardProps {
    user: UserDetails;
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

function StatusBadge({ active }: { active: boolean }) {
    if (active) {
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]">
                Active
            </span>
        );
    }
    return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)]">
            Inactive
        </span>
    );
}

function EmailVerifiedBadge({ verified }: { verified: boolean }) {
    if (verified) {
        return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]">
                Verified
            </span>
        );
    }
    return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
            Unverified
        </span>
    );
}

function formatUtcDateTime(dt: string | null): string {
    if (!dt) return "Never logged in";
    try {
        const d = new Date(dt);
        return d.toUTCString();
    } catch {
        return dt;
    }
}

export default function UserCard({ user }: UserCardProps) {
    const fullName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.userName;

    return (
        <div className="space-y-5">
            {/* Top User Summary Card */}
            <div className="rounded-2xl p-5 sm:p-6 shadow-xs bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-6">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#E8F2EF] dark:bg-[#102A27] text-[#004C4B] dark:text-[#00E5A3] flex items-center justify-center font-bold text-2xl sm:text-3xl shrink-0 overflow-hidden border-2 border-[#004C4B]/20 dark:border-[#00E5A3]/20">
                    {user.profilePictureUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={user.profilePictureUrl}
                            alt={fullName}
                            className="w-full h-full object-cover"
                        />
                    ) : (
                        fullName.charAt(0).toUpperCase() || "U"
                    )}
                </div>

                <div className="flex-1 text-center sm:text-left space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">
                            {fullName}
                        </h2>
                        <RoleBadge role={user.role} />
                        <StatusBadge active={user.isActive} />
                    </div>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        @{user.userName} • {user.email}
                    </p>

                    <p className="text-xs text-gray-400 dark:text-gray-500">
                        User ID: #{user.id}
                    </p>
                </div>
            </div>

            {/* Grid matching FarmCard: Property Facts & Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                {/* Personal Information Card */}
                <div className="min-w-0 rounded-xl p-5 shadow-[var(--shadow-card)] bg-[var(--surface)] border border-[var(--card-border)]">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)]">
                        <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                            Personal Details
                        </h2>
                    </div>

                    <div className="divide-y divide-[var(--border)]">
                        {/* First Name */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">First Name</p>
                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right">
                                {user.firstName || "—"}
                            </p>
                        </div>

                        {/* Last Name */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Last Name</p>
                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right">
                                {user.lastName || "—"}
                            </p>
                        </div>

                        {/* Username */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Username</p>
                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {user.userName}
                            </p>
                        </div>

                        {/* User ID */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">User ID</p>
                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                #{user.id}
                            </p>
                        </div>

                        {/* Role */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">System Role</p>
                            <div className="text-right">
                                <RoleBadge role={user.role} />
                            </div>
                        </div>

                        {/* Account Status */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Account Status</p>
                            <div className="text-right">
                                <StatusBadge active={user.isActive} />
                            </div>
                        </div>

                        {/* Email Verification */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Email Verification</p>
                            <div className="text-right">
                                <EmailVerifiedBadge verified={user.isEmailVerified} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Contact & Location Card */}
                <div className="min-w-0 rounded-xl p-5 shadow-[var(--shadow-card)] bg-[var(--surface)] border border-[var(--card-border)]">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)]">
                        <h2 className="text-base sm:text-lg font-semibold text-[var(--text-heading)]">
                            Contact & Location
                        </h2>
                    </div>

                    <div className="divide-y divide-[var(--border)]">
                        {/* Email Address */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Email Address</p>
                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right truncate max-w-[60%]">
                                {user.email}
                            </p>
                        </div>

                        {/* Phone Number */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Phone Number</p>
                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {user.phoneNumber || "N/A"}
                            </p>
                        </div>

                        {/* Country */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Country</p>
                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right">
                                {user.country || "N/A"}
                            </p>
                        </div>

                        {/* Address */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Address</p>
                            <p className="text-xs sm:text-sm font-medium text-[var(--foreground)] text-right truncate max-w-[60%]">
                                {user.address || "N/A"}
                            </p>
                        </div>

                        {/* Last Login (UTC) */}
                        <div className="flex items-center justify-between gap-3 py-2.5">
                            <p className="text-xs sm:text-sm text-[var(--text-hint)]">Last Login (UTC)</p>
                            <p className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] text-right">
                                {formatUtcDateTime(user.lastLoginAt)}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
