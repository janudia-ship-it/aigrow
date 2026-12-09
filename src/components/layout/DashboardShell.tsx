"use client";

import { useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import type { UserProfile } from "@/features/auth/types/auth.types";

interface DashboardShellProps {
    user: UserProfile;
    children: React.ReactNode;
}

export function DashboardShell({ user, children }: DashboardShellProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <div className="h-full flex flex-col overflow-hidden bg-[var(--background)]">
            {/* Skip to main content link for keyboard users */}
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-3.5 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:shadow-md dark:focus:bg-[var(--color-accent-mint)] dark:focus:text-[#001A1A]"
            >
                Skip to main content
            </a>

            {/* Top Header */}
            <div className="shrink-0">
                <Header
                    user={user}
                    onMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
                />
            </div>

            {/* Main Body */}
            <div className="flex-1 min-h-0 flex overflow-hidden">
                {/* Desktop Sidebar */}
                <div className="hidden md:flex md:flex-col shrink-0 h-full">
                    <Sidebar user={user} />
                </div>

                {/* Mobile Drawer */}
                <Sidebar
                    user={user}
                    isMobile
                    isOpen={mobileMenuOpen}
                    onClose={() => setMobileMenuOpen(false)}
                />

                {/* Main Content Area */}
                <main
                    id="main-content"
                    tabIndex={-1}
                    className="flex-1 w-full min-w-0 h-full overflow-y-auto p-4 sm:p-5 focus:outline-none"
                >
                    {children}
                </main>
            </div>
        </div>
    );
}
