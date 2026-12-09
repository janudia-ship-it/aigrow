"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
    LayoutDashboard,
    UserRound,
    Sprout,
    Cpu,
    Layers,
    Users,
    LogOut,
    X,
} from "lucide-react";

import type { UserProfile } from "@/features/auth/types/auth.types";

interface SidebarProps {
    user?: UserProfile | null;
    isMobile?: boolean;
    isOpen?: boolean;
    onClose?: () => void;
}

const baseNavItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "My Profile", href: "/profile", icon: UserRound },
    { name: "My Farm", href: "/farm", icon: Sprout },
    { name: "Devices", href: "/devices", icon: Cpu },
];

export function Sidebar({ user, isMobile = false, isOpen = false, onClose }: SidebarProps) {
    const pathname = usePathname();
    const router = useRouter();

    const role = user?.role?.toLowerCase()?.replace(/\s+/g, "");
    // Both admin and superadmin can see All Farms and All Devices
    const showAdminTabs = role === "admin" || role === "superadmin";
    const showSuperAdminTabs = role === "superadmin";

    const handleLogout = async () => {
        try {
            await fetch("/api/auth/logout", { method: "POST" });
            router.push("/login");
            router.refresh();
        } catch {
            router.push("/login");
        }
    };

    const linkClass = (href: string) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);
        return `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)] ${isActive
            ? "bg-[var(--color-primary)] text-white dark:bg-[var(--color-fertigating-bg-dark)] dark:text-[var(--color-accent-mint)] font-medium"
            : "text-[var(--foreground)]/80 hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
            }`;
    };

    const isRouteActive = (href: string) =>
        pathname === href || pathname.startsWith(`${href}/`);

    useEffect(() => {
        if (!isMobile || !isOpen || !onClose) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [isMobile, isOpen, onClose]);

    const handleLinkClick = () => {
        if (isMobile && onClose) {
            onClose();
        }
    };

    const navContent = (
        <nav aria-label="Primary navigation" className="space-y-1">
            {/* Base items — all roles */}
            {baseNavItems.map((item) => {
                const Icon = item.icon;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={handleLinkClick}
                        aria-current={isRouteActive(item.href) ? "page" : undefined}
                        className={linkClass(item.href)}
                    >
                        <Icon size={18} strokeWidth={2} />
                        <span>{item.name}</span>
                    </Link>
                );
            })}

            {/* Admin / SuperAdmin extra tabs */}
            {showAdminTabs && (
                <div className="pt-3 mt-3 border-t border-[var(--border)] space-y-1">
                    <p className="px-3 pb-1 text-xs font-medium text-[var(--text-hint)]">
                        Administration
                    </p>

                    <Link
                        href="/all-farms"
                        onClick={handleLinkClick}
                        aria-current={isRouteActive("/all-farms") ? "page" : undefined}
                        className={linkClass("/all-farms")}
                    >
                        <Layers size={18} strokeWidth={1.75} />
                        <span>All Farms</span>
                    </Link>

                    <Link
                        href="/all-devices"
                        onClick={handleLinkClick}
                        aria-current={isRouteActive("/all-devices") ? "page" : undefined}
                        className={linkClass("/all-devices")}
                    >
                        <Cpu size={18} strokeWidth={1.75} />
                        <span>All Devices</span>
                    </Link>

                    {showSuperAdminTabs && (
                        <Link
                            href="/all-users"
                            onClick={handleLinkClick}
                            aria-current={isRouteActive("/all-users") ? "page" : undefined}
                            className={linkClass("/all-users")}
                        >
                            <Users size={18} strokeWidth={1.75} />
                            <span>All Users</span>
                        </Link>
                    )}
                </div>
            )}
        </nav>
    );

    const logoutSection = (
        <div className="border-t border-[var(--border)] pt-3">
            <button
                type="button"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-[var(--foreground)]/80 transition-colors duration-150 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                onClick={() => {
                    if (isMobile && onClose) onClose();
                    handleLogout();
                }}
            >
                <LogOut size={18} strokeWidth={1.75} />
                <span>Logout</span>
            </button>
        </div>
    );

    // Mobile Off-canvas Drawer
    if (isMobile) {
        if (!isOpen) return null;

        return (
            <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
                {/* Backdrop */}
                <div
                    className="fixed inset-0 bg-black/50 transition-opacity"
                    onClick={onClose}
                    aria-hidden="true"
                />

                {/* Off-canvas Sheet */}
                <aside className="relative z-50 w-[260px] max-w-[85vw] h-full flex flex-col justify-between bg-[var(--surface)] border-r border-[var(--border)] p-4 shadow-xl overflow-y-auto">
                    <div>
                        {/* Drawer Header: Logo + Close */}
                        <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border)]">
                            <div className="flex items-center gap-2.5">
                                <Image
                                    src="/Images/Aigrow-logo.png"
                                    alt="AiGrow Logo"
                                    width={28}
                                    height={28}
                                    className="object-contain"
                                />
                                <span className="font-semibold text-base tracking-tight text-[var(--text-heading)]">
                                    AiGrow
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close menu"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Navigation */}
                        {navContent}
                    </div>

                    {/* Logout */}
                    {logoutSection}
                </aside>
            </div>
        );
    }

    // Desktop Static Sidebar
    return (
        <aside className="w-[240px] shrink-0 h-full flex flex-col justify-between px-3 py-4 bg-[var(--surface)] border-r border-[var(--border)]">
            <div className="flex-1 min-h-0 overflow-y-auto">
                {navContent}
            </div>
            <div className="shrink-0 pt-2">
                {logoutSection}
            </div>
        </aside>
    );
}

export default Sidebar;
