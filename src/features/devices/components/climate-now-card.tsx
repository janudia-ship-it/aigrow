"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import type { ClimateMetric, ClimateOverview, Sensor } from "../types/device";

interface ClimateNowCardProps {
    deviceId: number;
    climate: ClimateOverview | null;
    loading: boolean;
    error: string | null;
    isLiveConnected?: boolean;
}

const METRIC_LABELS: Record<string, string> = {
    AmbientTemperature: "Temperature",
    RelativeHumidity: "Humidity",
    Co2: "CO₂",
    LightIntensity: "Light",
};

const METRIC_ORDER = [
    "AmbientTemperature",
    "RelativeHumidity",
    "Co2",
    "LightIntensity",
];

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

function formatSensorAreas(sensor: Sensor): string {
    if (!sensor.areas || sensor.areas.length === 0) {
        return sensor.name;
    }
    return sensor.areas
        .map((a) => {
            if (a.zoneName && a.blockName) return `${a.zoneName} › ${a.blockName}`;
            return a.zoneName || a.blockName || sensor.name;
        })
        .join(", ");
}

function getOrderedMetrics(metrics: ClimateMetric[]): ClimateMetric[] {
    return [...metrics].sort((a, b) => {
        const idxA = METRIC_ORDER.indexOf(a.sensorType);
        const idxB = METRIC_ORDER.indexOf(b.sensorType);
        if (idxA === -1 && idxB === -1) return 0;
        if (idxA === -1) return 1;
        if (idxB === -1) return -1;
        return idxA - idxB;
    });
}

export default function ClimateNowCard({
    deviceId,
    climate,
    loading,
    error,
    isLiveConnected = false,
}: ClimateNowCardProps) {
    const devicesBase = useDevicesBasePath();

    if (loading && !climate) {
        return (
            <section className="rounded-xl border border-[var(--card-border)] p-4 sm:p-5 bg-[var(--surface)] shadow-[var(--shadow-card)] space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <Skeleton className="h-5 w-28" />
                    <Skeleton className="h-4 w-32" />
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="p-4 sm:p-5 space-y-3">
                            <div className="flex items-start justify-between gap-3">
                                <div className="space-y-1.5">
                                    <Skeleton className="h-5 w-24" />
                                    <Skeleton className="h-3.5 w-20" />
                                </div>
                                <Skeleton className="h-7 w-16" />
                            </div>
                            <div className="border-t border-[var(--border)] pt-3 space-y-2">
                                <Skeleton className="h-3.5 w-40" />
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        );
    }

    if (error && !climate) {
        return null;
    }

    if (!climate) return null;

    const orderedMetrics = getOrderedMetrics(climate.metrics || []);

    return (
        <section
            aria-labelledby="climate-now-heading"
            className="rounded-xl border border-[var(--card-border)] p-4 sm:p-5 bg-[var(--surface)] shadow-[var(--shadow-card)] space-y-4"
        >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                    <h2
                        id="climate-now-heading"
                        className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                    >
                        Climate now
                    </h2>
                    {isLiveConnected && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-[#00E5A3]">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-[#00E5A3] animate-pulse" />
                            Live
                        </span>
                    )}
                </div>

                <span className="text-xs text-[var(--text-hint)]">
                    {formatLastSeenRelative(climate.device?.lastSeenAt ?? null)}
                </span>
            </div>

            {/* 4-Column Unified Climate Metrics Strip */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--border)] overflow-hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px">
                    {orderedMetrics.map((metric) => {
                        const title =
                            METRIC_LABELS[metric.sensorType] ||
                            metric.displayName ||
                            metric.sensorType;
                        const sensorCount = metric.sensors?.length ?? 0;
                        const countLabel =
                            sensorCount === 0
                                ? "No sensors"
                                : sensorCount === 1
                                    ? "1 sensor"
                                    : `Average of ${sensorCount} sensors`;
                        const unit = metric.unit ?? "";

                        return (
                            <div
                                key={metric.sensorType}
                                className="p-4 sm:p-5 bg-[var(--surface)] flex flex-col justify-between min-w-0"
                            >
                                {/* Top: Metric Label & Aggregate Value */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="text-sm sm:text-base font-semibold text-[var(--foreground)] truncate">
                                            {title}
                                        </p>
                                        <p className="text-xs text-[var(--text-hint)] mt-0.5">
                                            {countLabel}
                                        </p>
                                    </div>

                                    <div className="flex items-baseline gap-1 shrink-0 text-right">
                                        <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--foreground)]">
                                            {formatMetricNumber(metric.average)}
                                        </span>
                                        {unit && (
                                            <span className="text-xs text-[var(--text-hint)] font-medium">
                                                {unit}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Bottom: Sensor Areas & Individual Values */}
                                <div className="mt-3.5 pt-3 border-t border-[var(--border)] space-y-1.5">
                                    {sensorCount === 0 ? (
                                        <p className="text-xs text-[var(--text-hint)] italic">
                                            No sensors assigned
                                        </p>
                                    ) : (
                                        metric.sensors.map((sensor) => (
                                            <Link
                                                key={sensor.id}
                                                href={`${devicesBase}/${deviceId}/sensors/${sensor.id}`}
                                                className="flex items-center justify-between gap-2 text-xs text-[var(--text-hint)] hover:text-[var(--text-heading)] transition-colors group"
                                            >
                                                <span className="truncate group-hover:underline">
                                                    {formatSensorAreas(sensor)}
                                                </span>
                                                {sensorCount > 1 && (
                                                    <span className="font-mono font-medium tabular-nums text-[var(--foreground)] shrink-0">
                                                        {formatMetricNumber(sensor.value)}
                                                        {unit ? ` ${unit}` : ""}
                                                    </span>
                                                )}
                                            </Link>
                                        ))
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
