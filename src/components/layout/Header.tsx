"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    Bell,
    ChevronDown,
    UserRound,
    LogOut,
    Menu,
    CheckCircle2,
} from "lucide-react";

import { ThemeSwitcher } from "./ThemeSwitcher";
import { LanguageSwitcher } from "./LanguageSwitcher";
import type { UserProfile } from "@/features/auth/types/auth.types";

interface HeaderProps {
    user?: UserProfile | null;
    onMenuToggle?: () => void;
}

export function Header({ user, onMenuToggle }: HeaderProps) {
    const router = useRouter();
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const profileRef = useRef<HTMLDivElement>(null);
    const notificationsRef = useRef<HTMLDivElement>(null);

    const displayName =
        `${user?.firstName || ""} ${user?.lastName || ""}`.trim() ||
        user?.userName ||
        "Account";

    const displayEmail = user?.email || "";
    const profilePic = user?.profilePictureUrl || "/Images/default image.jpg";

    useEffect(() => {
        if (!isProfileOpen && !isNotificationsOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsProfileOpen(false);
                setIsNotificationsOpen(false);
            }
        };

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node;
            if (isProfileOpen && profileRef.current && !profileRef.current.contains(target)) {
                setIsProfileOpen(false);
            }
            if (isNotificationsOpen && notificationsRef.current && !notificationsRef.current.contains(target)) {
                setIsNotificationsOpen(false);
            }
        };

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isProfileOpen, isNotificationsOpen]);

    const handleLogout = async () => {
        setIsProfileOpen(false);
        try {
            await fetch("/api/auth/logout", { method: "POST" });
            router.push("/login");
            router.refresh();
        } catch {
            router.push("/login");
        }
    };

    return (
        <header className="h-16 w-full bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-between px-4 sm:px-6 transition-colors duration-150">

            {/* Left: Mobile Hamburger + Logo */}
            <div className="flex items-center gap-3">
                {onMenuToggle && (
                    <button
                        type="button"
                        onClick={onMenuToggle}
                        aria-label="Toggle navigation menu"
                        className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                    >
                        <Menu size={18} />
                    </button>
                )}

                <Link
                    href="/dashboard"
                    aria-label="AiGrow Dashboard Home"
                    className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                >
                    <Image
                        src="/Images/Aigrow-logo.png"
                        alt="AiGrow Logo"
                        width={30}
                        height={30}
                        priority
                        className="object-contain"
                    />
                    <span className="font-semibold text-base tracking-tight text-[var(--text-heading)]">
                        AiGrow
                    </span>
                </Link>
            </div>

            {/* Right: Header Actions */}
            <div className="flex items-center gap-2 sm:gap-2.5">

                {/* Theme Switcher */}
                <ThemeSwitcher />

                {/* Language Switcher */}
                <LanguageSwitcher />

                {/* Notifications */}
                <div className="relative" ref={notificationsRef}>
                    <button
                        type="button"
                        aria-label="Notifications"
                        aria-expanded={isNotificationsOpen}
                        aria-haspopup="dialog"
                        onClick={() => {
                            setIsProfileOpen(false);
                            setIsNotificationsOpen((prev) => !prev);
                        }}
                        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                    >
                        <Bell size={16} />
                    </button>

                    {isNotificationsOpen && (
                        <div
                            role="dialog"
                            aria-label="Notifications"
                            className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 shadow-lg"
                        >
                            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--border)]">
                                <span className="text-sm font-semibold text-[var(--foreground)]">
                                    Notifications
                                </span>
                                <span className="text-xs font-medium text-[var(--text-heading)]">
                                    All caught up
                                </span>
                            </div>
                            <div className="flex items-start gap-2.5 py-1.5 text-xs text-[var(--text-hint)]">
                                <CheckCircle2 size={16} className="text-[var(--color-success)] shrink-0 mt-0.5" />
                                <p>No active system alerts. Farm telemetry is operating normally.</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* User Profile Dropdown */}
                <div className="relative" ref={profileRef}>

                    <button
                        type="button"
                        onClick={() => {
                            setIsNotificationsOpen(false);
                            setIsProfileOpen((prev) => !prev);
                        }}
                        aria-expanded={isProfileOpen}
                        aria-haspopup="menu"
                        aria-label={`Account menu for ${displayName}`}
                        className="flex items-center gap-2 rounded-lg py-1 px-1.5 hover:bg-[var(--surface-muted)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
                    >
                        <div className="relative w-8 h-8 shrink-0">
                            <Image
                                src={profilePic || "/Images/default image.jpg"}
                                alt={displayName}
                                fill
                                sizes="32px"
                                className="rounded-full object-cover border border-[var(--border)]"
                            />
                        </div>

                        <span className="hidden sm:block text-sm font-medium text-[var(--foreground)] max-w-[140px] truncate">
                            {displayName}
                        </span>

                        <ChevronDown
                            size={15}
                            className={`text-[var(--text-hint)] transition-transform duration-150 ${isProfileOpen ? "rotate-180" : ""}`}
                        />
                    </button>

                    {/* Dropdown */}
                    {isProfileOpen && (
                        <div
                            role="menu"
                            aria-label="User account menu"
                            className="absolute right-0 top-11 z-50 w-56 rounded-xl border border-[var(--card-border)] bg-[var(--surface)] py-1.5 shadow-lg"
                        >
                            <div className="border-b border-[var(--border)] px-3.5 py-2.5">
                                <p className="text-sm font-semibold text-[var(--foreground)] truncate">
                                    {displayName}
                                </p>
                                {displayEmail && (
                                    <p className="text-xs text-[var(--text-hint)] truncate">
                                        {displayEmail}
                                    </p>
                                )}
                            </div>

                            <Link
                                href="/profile"
                                role="menuitem"
                                onClick={() => setIsProfileOpen(false)}
                                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors focus-visible:outline-none focus-visible:bg-[var(--surface-muted)]"
                            >
                                <UserRound size={16} />
                                My Profile
                            </Link>

                            <button
                                type="button"
                                role="menuitem"
                                onClick={handleLogout}
                                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-red-50 dark:focus-visible:bg-red-950/30"
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                    )}

                </div>
            </div>
        </header>
    );
}

export default Header;
