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
        <div className="relative z-10 h-full flex flex-col p-3 sm:p-4 md:p-6 overflow-hidden">
            {/* Top Header with Hamburger Toggle - Fixed at top, does not scroll */}
            <div className="shrink-0 mb-3 sm:mb-4 md:mb-6">
                <Header
                    user={user}
                    onMenuToggle={() => setMobileMenuOpen((prev) => !prev)}
                />
            </div>

            {/* Main Body */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-4 md:gap-6 overflow-hidden">
                {/* Desktop Sidebar - Fixed on left, does not scroll with page content */}
                <div className="hidden md:flex md:flex-col shrink-0 h-full">
                    <Sidebar user={user} />
                </div>

                {/* Mobile Drawer (slides out when hamburger is clicked) */}
                <Sidebar
                    user={user}
                    isMobile
                    isOpen={mobileMenuOpen}
                    onClose={() => setMobileMenuOpen(false)}
                />

                {/* Main Content Area - Only this container scrolls */}
                <main className="flex-1 w-full min-w-0 h-full overflow-y-auto pb-6 no-scrollbar">
                    {children}
                </main>
            </div>
        </div>
    );
}
