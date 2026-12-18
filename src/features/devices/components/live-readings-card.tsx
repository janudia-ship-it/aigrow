"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import type { Sensor, SensorType } from "../types/device";

interface LiveReadingsCardProps {
    deviceId: number;
    sensors: Sensor[];
    lastSeenAt: string | null;
    getSensorType: (typeKey: string | null | undefined) => SensorType | undefined;
    isLiveConnected?: boolean;
}

function formatLastSeenRelative(lastSeenAt: string | null): string {
    if (!lastSeenAt) return "Never connected";
    const ts = new Date(lastSeenAt).getTime();
    if (isNaN(ts)) return lastSeenAt;

    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 45) return "Last seen just now";
    if (diffSec < 60) return `Last seen ${diffSec}s ago`;
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `Last seen ${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `Last seen ${diffHr}h ago`;
    return `Last seen ${new Date(lastSeenAt).toLocaleString()}`;
}

function formatMetricNumber(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(val)) return "—";
    if (Math.abs(val) >= 1000) {
        return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    return Number(val.toFixed(2)).toString();
}

export default function LiveReadingsCard({
    deviceId,
    sensors,
    lastSeenAt,
    getSensorType,
    isLiveConnected = false,
}: LiveReadingsCardProps) {
    const devicesBase = useDevicesBasePath();

    return (
        <section
            aria-labelledby="live-readings-heading"
            className="rounded-xl border border-[var(--card-border)] p-4 sm:p-5 bg-[var(--surface)] shadow-[var(--shadow-card)] space-y-4"
        >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                    <h2
                        id="live-readings-heading"
                        className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                    >
                        Live readings
                    </h2>
                    {isLiveConnected && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#00E5A3]">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#00E5A3] animate-pulse" />
                            Live
                        </span>
                    )}
                </div>

                <span className="text-xs text-[var(--text-hint)]">
                    {formatLastSeenRelative(lastSeenAt)}
                </span>
            </div>

            {sensors.length === 0 ? (
                <p className="text-sm text-[var(--text-hint)] py-4 text-center">
                    No sensors configured for this device.
                </p>
            ) : (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--border)] overflow-hidden">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
                        {sensors.map((sensor) => {
                            const typeInfo = getSensorType(sensor.sensorType);
                            const typeLabel =
                                typeInfo?.displayName || sensor.sensorType || "Sensor";
                            const unit = sensor.unit || typeInfo?.unit || "";

                            return (
                                <div
                                    key={sensor.id}
                                    className="p-4 sm:p-5 bg-[var(--surface)] flex flex-col justify-between min-w-0"
                                >
                                    {/* Top: Sensor Name, Type & Live Value */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-sm sm:text-base font-semibold text-[var(--foreground)] truncate">
                                                {sensor.name}
                                            </p>
                                            <p className="text-xs text-[var(--text-hint)] mt-0.5 truncate">
                                                {typeLabel}
                                            </p>
                                        </div>

                                        <div className="flex items-baseline gap-1 shrink-0 text-right">
                                            <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--foreground)]">
                                                {formatMetricNumber(sensor.value)}
                                            </span>
                                            {unit && (
                                                <span className="text-xs text-[var(--text-hint)] font-medium">
                                                    {unit}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bottom: Link to Sensor Readings */}
                                    <div className="mt-3.5 pt-3 border-t border-[var(--border)]">
                                        <Link
                                            href={`${devicesBase}/${deviceId}/sensors/${sensor.id}`}
                                            className="inline-flex items-center gap-1 text-xs text-[var(--text-hint)] hover:text-[var(--text-heading)] transition-colors group"
                                        >
                                            <span className="group-hover:underline">View readings</span>
                                            <ArrowRight size={12} />
                                        </Link>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </section>
    );
}
