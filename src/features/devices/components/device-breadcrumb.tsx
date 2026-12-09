"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
    label: string;
    href?: string;
}

interface DeviceBreadcrumbProps {
    deviceId?: number | null;
    deviceName?: string | null;
    farmId?: number | null;
    farmName?: string | null;
    trail?: BreadcrumbItem[];
}

export default function DeviceBreadcrumb({
    deviceId,
    deviceName,
    farmId,
    farmName,
    trail = [],
}: DeviceBreadcrumbProps) {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const effectivePath = mounted ? pathname : "";
    const isAllDevicesRoute = effectivePath?.startsWith("/all-devices");
    const isAllFarmsRoute = effectivePath?.startsWith("/all-farms");
    const isMyFarmRoute = effectivePath?.startsWith("/farm");
    const devicesBase = isAllDevicesRoute
        ? "/all-devices"
        : isAllFarmsRoute
        ? "/all-farms/farm/devices"
        : isMyFarmRoute
        ? "/farm/devices"
        : "/devices";
    const hasTrail = trail.length > 0;
    const deviceLabel =
        deviceName || (deviceId ? `Device #${deviceId}` : "Device");

    return (
        <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 sm:gap-2 flex-wrap text-xs sm:text-sm text-gray-500 dark:text-gray-400 min-w-0"
        >
            {isAllDevicesRoute ? (
                <Link
                    href="/all-devices"
                    className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition"
                >
                    All devices
                </Link>
            ) : isAllFarmsRoute ? (
                <>
                    <Link
                        href="/all-farms"
                        className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition"
                    >
                        All farms
                    </Link>
                    <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    <Link
                        href={farmId ? `/all-farms/${farmId}` : "/all-farms"}
                        className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition truncate max-w-[160px] sm:max-w-xs"
                    >
                        {farmName || "Farm"}
                    </Link>
                </>
            ) : isMyFarmRoute ? (
                <>
                    <Link
                        href="/farm"
                        className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition"
                    >
                        My farm
                    </Link>
                    <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    <Link
                        href={farmId ? `/farm/${farmId}` : "/farm"}
                        className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition truncate max-w-[160px] sm:max-w-xs"
                    >
                        {farmName || "Farm"}
                    </Link>
                </>
            ) : (
                <Link
                    href="/devices"
                    className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition"
                >
                    Devices
                </Link>
            )}

            {deviceId && (
                <>
                    <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    {hasTrail ? (
                        <Link
                            href={`${devicesBase}/${deviceId}`}
                            className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition truncate max-w-[160px] sm:max-w-xs"
                        >
                            {deviceLabel}
                        </Link>
                    ) : (
                        <span className="font-medium text-gray-900 dark:text-gray-100 truncate max-w-[160px] sm:max-w-xs">
                            {deviceLabel}
                        </span>
                    )}
                </>
            )}

            {trail.map((item, idx) => {
                const isLast = idx === trail.length - 1;
                return (
                    <span
                        key={`${item.label}-${idx}`}
                        className="inline-flex items-center gap-1.5 sm:gap-2 min-w-0"
                    >
                        <ChevronRight size={14} className="text-gray-400 shrink-0" />
                        {item.href && !isLast ? (
                            <Link
                                href={item.href}
                                className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition truncate max-w-[160px] sm:max-w-xs"
                            >
                                {item.label}
                            </Link>
                        ) : (
                            <span
                                className={`truncate max-w-[180px] sm:max-w-xs ${
                                    isLast
                                        ? "font-medium text-gray-900 dark:text-gray-100"
                                        : ""
                                }`}
                            >
                                {item.label}
                            </span>
                        )}
                    </span>
                );
            })}
        </nav>
    );
}
