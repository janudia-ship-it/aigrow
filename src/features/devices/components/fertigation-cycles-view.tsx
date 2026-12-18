"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
    RefreshCw,
    AlertCircle,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { useFertigationCycles } from "../hooks/use-fertigation-cycles";
import { useFeeds } from "../hooks/use-feeds";
import { useDeviceById } from "../hooks/use-device-by-id";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import DeviceBreadcrumb from "./device-breadcrumb";
import type {
    FertigationCycleFeed,
    FertigatorTimelineItem,
    ServedArea,
} from "../types/device";

interface FertigationCyclesViewProps {
    deviceId: number;
    embedded?: boolean;
}

function toLocalDateInputValue(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function addDaysToDateInput(dateStr: string, days: number): string {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    dt.setDate(dt.getDate() + days);
    return toLocalDateInputValue(dt);
}

function formatAreaLabel(area: ServedArea): string {
    if (!area.zoneName && !area.blockName) return "Whole Farm";
    if (area.zoneName && area.blockName) return `${area.zoneName} › ${area.blockName}`;
    return area.zoneName || area.blockName || "Whole Farm";
}

function formatFeedLabel(feed: FertigationCycleFeed): string {
    if (feed.isDeleted) return "Deleted feed";
    if (!feed.area) return feed.feedType || `Feed #${feed.id}`;
    return formatAreaLabel(feed.area);
}

function formatFeedTypeLabel(feedType: string | null): string {
    if (!feedType) return "";
    if (feedType === "Nft") return "NFT tank";
    if (feedType === "Feed") return "Feed tank";
    return feedType;
}

function formatDurationMinutes(startedAt: string, endedAt: string | null): string {
    if (!endedAt) return "Ongoing";
    const startMs = new Date(startedAt).getTime();
    const endMs = new Date(endedAt).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs < startMs) return "—";
    const totalSec = Math.floor((endMs - startMs) / 1000);
    if (totalSec < 60) return `${totalSec} sec`;
    const mins = Math.round(totalSec / 60);
    return `${mins} min`;
}

function formatModeLabel(mode: string): string {
    switch (mode) {
        case "FertigateWithDrain":
            return "Fertigate with drain";
        case "FreshwaterWithDrain":
            return "Freshwater with drain";
        default:
            return mode;
    }
}

function formatDayHeading(isoDateTime: string): string {
    const d = new Date(isoDateTime);
    if (isNaN(d.getTime())) return isoDateTime;
    return d.toLocaleDateString([], {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

function getDayKey(isoDateTime: string): string {
    return isoDateTime.slice(0, 10);
}

export default function FertigationCyclesView({
    deviceId,
    embedded = false,
}: FertigationCyclesViewProps) {
    const devicesBase = useDevicesBasePath();
    const baseDevicePath = `${devicesBase}/${deviceId}`;
    const { device } = useDeviceById(deviceId);

    const todayStr = useMemo(() => toLocalDateInputValue(new Date()), []);
    const [preset, setPreset] = useState<"7" | "30" | "90" | "custom">("7");
    const [fromDate, setFromDate] = useState(() => addDaysToDateInput(todayStr, -6));
    const [toDate, setToDate] = useState(todayStr);
    const [feedIdFilter, setFeedIdFilter] = useState<string>("");
    const [page, setPage] = useState(1);

    const { feeds } = useFeeds(deviceId, true, false);

    const handlePresetChange = (val: "7" | "30" | "90" | "custom") => {
        setPreset(val);
        setPage(1);
        if (val !== "custom") {
            const days = Number(val);
            setToDate(todayStr);
            setFromDate(addDaysToDateInput(todayStr, -(days - 1)));
        }
    };

    const dateRangeError = useMemo(() => {
        if (!fromDate || !toDate) return "Both From and To dates are required.";
        const fromMs = new Date(`${fromDate}T00:00:00`).getTime();
        const toExclusiveStr = addDaysToDateInput(toDate, 1);
        const toMs = new Date(`${toExclusiveStr}T00:00:00`).getTime();
        if (isNaN(fromMs) || isNaN(toMs)) return "Invalid date selection.";
        if (toMs <= fromMs) return "To date must be on or after From date.";
        const diffDays = (toMs - fromMs) / (1000 * 60 * 60 * 24);
        if (diffDays > 184) return "Date range cannot exceed 184 days.";
        return null;
    }, [fromDate, toDate]);

    const queryParams = useMemo(
        () => ({
            from: dateRangeError ? "" : `${fromDate}T00:00:00`,
            to: dateRangeError ? "" : `${addDaysToDateInput(toDate, 1)}T00:00:00`,
            feedId: feedIdFilter ? Number(feedIdFilter) : undefined,
            page,
            pageSize: 20,
        }),
        [dateRangeError, fromDate, toDate, feedIdFilter, page]
    );

    const { data, loading, error, refetch } = useFertigationCycles(
        deviceId,
        queryParams
    );

    const items: FertigatorTimelineItem[] = useMemo(() => data?.items ?? [], [data?.items]);

    const groupedByDay = useMemo(() => {
        const groups: { key: string; heading: string; entries: FertigatorTimelineItem[] }[] = [];
        const map = new Map<string, { key: string; heading: string; entries: FertigatorTimelineItem[] }>();

        for (const item of items) {
            const key = getDayKey(item.startedAt);
            let group = map.get(key);
            if (!group) {
                group = {
                    key,
                    heading: formatDayHeading(item.startedAt),
                    entries: [],
                };
                map.set(key, group);
                groups.push(group);
            }
            group.entries.push(item);
        }
        return groups;
    }, [items]);

    return (
        <div className="space-y-5">
            {/* Top Route Breadcrumb & Actions */}
            {!embedded && (
                <div className="flex items-center justify-between flex-wrap gap-2.5">
                    <DeviceBreadcrumb
                        deviceId={deviceId}
                        deviceName={device?.name}
                        farmId={device?.assignment?.farmId}
                        farmName={device?.assignment?.farmName}
                        trail={[{ label: "History" }]}
                    />
                </div>
            )}

            {/* Topic & Filters */}
            <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--foreground)]">
                        {embedded ? "Fertigation History" : "Fertigation Cycles"}
                    </h1>

                    <div
                        role="group"
                        aria-label="Date range presets"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1"
                    >
                        {(
                            [
                                { value: "7", label: "7d" },
                                { value: "30", label: "30d" },
                                { value: "90", label: "90d" },
                                { value: "custom", label: "Custom" },
                            ] as const
                        ).map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                aria-pressed={preset === opt.value}
                                onClick={() => handlePresetChange(opt.value)}
                                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${preset === opt.value
                                        ? "bg-[var(--color-primary)] text-white dark:bg-[var(--color-accent-mint)] dark:text-[#001A1A]"
                                        : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                    }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-2.5">
                    <div className="w-full sm:w-44">
                        <label
                            htmlFor="fertigation-filter-from"
                            className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                        >
                            From
                        </label>
                        <input
                            id="fertigation-filter-from"
                            type="date"
                            value={fromDate}
                            onChange={(e) => {
                                setPreset("custom");
                                setFromDate(e.target.value);
                                setPage(1);
                            }}
                            className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors tabular-nums"
                        />
                    </div>

                    <div className="w-full sm:w-44">
                        <label
                            htmlFor="fertigation-filter-to"
                            className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                        >
                            To
                        </label>
                        <input
                            id="fertigation-filter-to"
                            type="date"
                            value={toDate}
                            onChange={(e) => {
                                setPreset("custom");
                                setToDate(e.target.value);
                                setPage(1);
                            }}
                            className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors tabular-nums"
                        />
                    </div>

                    <div className="w-full sm:w-56">
                        <label
                            htmlFor="fertigation-filter-feed"
                            className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                        >
                            Feed
                        </label>
                        <select
                            id="fertigation-filter-feed"
                            value={feedIdFilter}
                            onChange={(e) => {
                                setFeedIdFilter(e.target.value);
                                setPage(1);
                            }}
                            className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors cursor-pointer"
                        >
                            <option value="">All feeds</option>
                            {feeds.map((f) => (
                                <option key={f.id} value={String(f.id)}>
                                    {f.area?.zoneName || f.area?.blockName
                                        ? [f.area?.zoneName, f.area?.blockName].filter(Boolean).join(" › ")
                                        : "Whole Farm"}{" "}
                                    ({f.feedType})
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {dateRangeError && (
                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400"
                    >
                        <AlertCircle size={15} className="shrink-0" />
                        <span>{dateRangeError}</span>
                    </div>
                )}
            </div>

            {/* Table Container (matches All Devices / All Farms) */}
            <div className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] overflow-hidden">
                {/* Table Header */}
                <div className="hidden md:grid md:grid-cols-12 items-center bg-[var(--surface-muted)] border-b border-[var(--border)] px-5 py-3 text-xs font-semibold text-[var(--text-hint)] uppercase tracking-wider">
                    <div className="col-span-2">Started</div>
                    <div className="col-span-2">Feed</div>
                    <div className="col-span-3">Run</div>
                    <div className="col-span-2">Level</div>
                    <div className="col-span-2">Started by</div>
                    <div className="col-span-1 text-right">Status</div>
                </div>

                {error ? (
                    <div
                        role="alert"
                        className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-red-600 dark:text-red-400"
                    >
                        <div className="flex items-center gap-2 min-w-0">
                            <AlertCircle size={16} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => refetch()}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-800 bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/40 transition-colors cursor-pointer shrink-0"
                        >
                            <RefreshCw size={12} />
                            <span>Retry</span>
                        </button>
                    </div>
                ) : loading ? (
                    <div className="divide-y divide-[var(--border)]" aria-busy="true" aria-label="Loading fertigator timeline">
                        {[0, 1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-16 bg-[var(--surface-muted)]/50 animate-pulse"
                            />
                        ))}
                    </div>
                ) : items.length === 0 ? (
                    <div className="py-12 px-4 text-center space-y-2">
                        <p className="text-sm font-medium text-[var(--foreground)]">
                            No timeline entries found for the selected filters.
                        </p>
                        {(preset !== "7" || feedIdFilter !== "") && (
                            <button
                                type="button"
                                onClick={() => {
                                    handlePresetChange("7");
                                    setFeedIdFilter("");
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-heading)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            >
                                Reset filters
                            </button>
                        )}
                    </div>
                ) : (
                    <div>
                        {groupedByDay.map((group) => (
                            <div key={group.key}>
                                <div className="flex items-center justify-between px-4 md:px-5 py-2 bg-[var(--surface-muted)]/70 border-y border-[var(--border)] first:border-t-0 text-xs font-medium text-[var(--text-hint)]">
                                    <span>{group.heading}</span>
                                    <span className="font-mono tabular-nums">
                                        {group.entries.length} {group.entries.length === 1 ? "event" : "events"}
                                    </span>
                                </div>
                                <div className="divide-y divide-[var(--border)]">
                                    {group.entries.map((item, idx) => {
                                        const rowKey = `${item.type}-${item.cycle?.id ?? item.irrigation?.actuatorId ?? idx}-${item.startedAt}`;
                                        const startLvl = item.cycle?.start.levelLitres ?? null;
                                        const endLvl = item.cycle?.end.levelLitres ?? null;
                                        const levelDiff =
                                            startLvl !== null && endLvl !== null
                                                ? Number((endLvl - startLvl).toFixed(2))
                                                : null;

                                        return (
                                            <div
                                                key={rowKey}
                                                className="px-4 md:px-5 py-3.5 hover:bg-[var(--surface-muted)]/60 transition-colors text-sm"
                                            >
                                                {/* Mobile Card Layout (< md) */}
                                                <div className="md:hidden space-y-2.5">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="min-w-0">
                                                            <p className="font-mono font-medium text-[var(--foreground)] tabular-nums">
                                                                {new Date(item.startedAt).toLocaleTimeString([], {
                                                                    hour: "numeric",
                                                                    minute: "2-digit",
                                                                })}
                                                                <span className="ml-2 text-xs font-normal text-[var(--text-hint)]">
                                                                    · {formatDurationMinutes(item.startedAt, item.endedAt)}
                                                                </span>
                                                            </p>
                                                            <p
                                                                className={`text-xs mt-0.5 truncate ${item.feed.isDeleted
                                                                        ? "text-[var(--text-hint)] italic"
                                                                        : "text-[var(--text-hint)] font-medium"
                                                                    }`}
                                                            >
                                                                {formatFeedLabel(item.feed)}
                                                                {!item.feed.isDeleted && item.feed.feedType
                                                                    ? ` · ${formatFeedTypeLabel(item.feed.feedType)}`
                                                                    : ""}
                                                            </p>
                                                        </div>

                                                        <div className="shrink-0">
                                                            {item.type === "Cycle" && item.cycle ? (
                                                                item.cycle.completed ? (
                                                                    <Link
                                                                        href={`${baseDevicePath}/history/${item.cycle.id}`}
                                                                        className="inline-flex items-center gap-1 rounded-md bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)] px-2.5 py-1 text-xs font-medium hover:opacity-90 transition-opacity"
                                                                    >
                                                                        <span>Completed</span>
                                                                        <ChevronRight size={12} />
                                                                    </Link>
                                                                ) : (
                                                                    <span className="inline-flex items-center rounded-md bg-[var(--color-badge-offline-bg)] text-[var(--color-badge-offline-text)] dark:bg-[var(--color-badge-offline-bg-dark)] dark:text-[var(--color-badge-offline-text-dark)] px-2.5 py-1 text-xs font-medium">
                                                                        Stopped
                                                                    </span>
                                                                )
                                                            ) : item.endedAt === null ? (
                                                                <span className="inline-flex items-center rounded-md bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)] px-2.5 py-1 text-xs font-medium">
                                                                    Running
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center rounded-md bg-[var(--surface-muted)] text-[var(--text-hint)] px-2.5 py-1 text-xs font-medium">
                                                                    Ended
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div>
                                                        {item.type === "Cycle" && item.cycle ? (
                                                            <>
                                                                <p className="font-medium text-[var(--foreground)]">
                                                                    {formatModeLabel(item.cycle.mode)}
                                                                </p>
                                                                {item.cycle.recipe?.name && (
                                                                    <p className="text-xs text-[var(--text-hint)] mt-0.5 truncate">
                                                                        Recipe: {item.cycle.recipe.name}
                                                                    </p>
                                                                )}
                                                            </>
                                                        ) : item.irrigation ? (
                                                            <div className="space-y-1">
                                                                <p className="font-medium text-[var(--foreground)]">
                                                                    Irrigation
                                                                </p>
                                                                <p className="text-xs text-[var(--text-hint)]">
                                                                    {item.irrigation.actuatorName} · {item.irrigation.deviceName}
                                                                    {item.irrigation.isDeleted ? " (Deleted)" : ""}
                                                                </p>
                                                                {item.irrigation.areas.length > 0 && (
                                                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                                                        {item.irrigation.areas.map((a, aIdx) => (
                                                                            <span
                                                                                key={aIdx}
                                                                                className="inline-flex items-center rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--text-hint)] bg-[var(--surface-muted)]"
                                                                            >
                                                                                {formatAreaLabel(a)}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : null}
                                                    </div>

                                                    {item.type === "Cycle" && item.cycle && (
                                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)] text-xs">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                {startLvl !== null || endLvl !== null ? (
                                                                    <>
                                                                        <span className="font-mono text-[var(--foreground)] font-medium tabular-nums">
                                                                            {startLvl !== null ? startLvl.toLocaleString() : "—"} →{" "}
                                                                            {endLvl !== null ? `${endLvl.toLocaleString()} L` : "—"}
                                                                        </span>
                                                                        {levelDiff !== null && (
                                                                            <span
                                                                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums ${levelDiff > 0
                                                                                        ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                                                                        : levelDiff < 0
                                                                                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                                                            : "bg-[var(--surface-muted)] text-[var(--text-hint)]"
                                                                                    }`}
                                                                            >
                                                                                {levelDiff > 0 ? `+${levelDiff.toLocaleString()} L` : `${levelDiff.toLocaleString()} L`}
                                                                            </span>
                                                                        )}
                                                                    </>
                                                                ) : (
                                                                    <span className="text-[var(--text-hint)]">No level data</span>
                                                                )}
                                                            </div>
                                                            <div className="text-right text-[var(--text-hint)] truncate max-w-[45%]">
                                                                {item.cycle.trigger}
                                                                {(item.cycle.schedule?.name || item.cycle.startedBy?.name)
                                                                    ? ` · ${item.cycle.schedule?.name || item.cycle.startedBy?.name}`
                                                                    : ""}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Desktop Table Row Layout (>= md) */}
                                                <div className="hidden md:grid md:grid-cols-12 items-center">
                                                    {/* Started */}
                                                    <div className="col-span-2 min-w-0 pr-2">
                                                        <p className="font-mono font-medium text-[var(--foreground)] tabular-nums">
                                                            {new Date(item.startedAt).toLocaleTimeString([], {
                                                                hour: "numeric",
                                                                minute: "2-digit",
                                                            })}
                                                        </p>
                                                        <p className="text-xs font-mono text-[var(--text-hint)] mt-0.5 tabular-nums">
                                                            {formatDurationMinutes(item.startedAt, item.endedAt)}
                                                        </p>
                                                    </div>

                                                    {/* Feed */}
                                                    <div className="col-span-2 min-w-0 pr-2">
                                                        <p
                                                            className={`font-medium truncate max-w-full ${item.feed.isDeleted
                                                                    ? "text-[var(--text-hint)] italic"
                                                                    : "text-[var(--foreground)]"
                                                                }`}
                                                        >
                                                            {formatFeedLabel(item.feed)}
                                                        </p>
                                                        {!item.feed.isDeleted && item.feed.feedType && (
                                                            <p className="text-xs text-[var(--text-hint)] mt-0.5">
                                                                {formatFeedTypeLabel(item.feed.feedType)}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Run */}
                                                    <div className="col-span-3 min-w-0 pr-2">
                                                        {item.type === "Cycle" && item.cycle ? (
                                                            <>
                                                                <p className="font-medium text-[var(--foreground)]">
                                                                    {formatModeLabel(item.cycle.mode)}
                                                                </p>
                                                                {item.cycle.recipe?.name && (
                                                                    <p className="text-xs text-[var(--text-hint)] mt-0.5 truncate max-w-full">
                                                                        {item.cycle.recipe.name}
                                                                    </p>
                                                                )}
                                                            </>
                                                        ) : item.irrigation ? (
                                                            <div className="space-y-1 max-w-full">
                                                                <p className="font-medium text-[var(--foreground)]">
                                                                    Irrigation
                                                                </p>
                                                                <p className="text-xs text-[var(--text-hint)] truncate">
                                                                    {item.irrigation.actuatorName} · {item.irrigation.deviceName}
                                                                    {item.irrigation.isDeleted ? " (Deleted)" : ""}
                                                                </p>
                                                                {item.irrigation.areas.length > 0 && (
                                                                    <div className="flex flex-wrap gap-1 pt-0.5">
                                                                        {item.irrigation.areas.map((a, aIdx) => (
                                                                            <span
                                                                                key={aIdx}
                                                                                className="inline-flex items-center rounded-md border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--text-hint)] bg-[var(--surface-muted)]"
                                                                            >
                                                                                {formatAreaLabel(a)}
                                                                            </span>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <p className="text-[var(--text-hint)]">—</p>
                                                        )}
                                                    </div>

                                                    {/* Level */}
                                                    <div className="col-span-2 min-w-0 pr-2">
                                                        {item.type === "Cycle" && item.cycle && (startLvl !== null || endLvl !== null) ? (
                                                            <div className="inline-flex flex-col items-start gap-1">
                                                                <span className="text-xs sm:text-sm font-mono font-medium text-[var(--foreground)] tabular-nums">
                                                                    {startLvl !== null ? startLvl.toLocaleString() : "—"} →{" "}
                                                                    {endLvl !== null ? `${endLvl.toLocaleString()} L` : "—"}
                                                                </span>
                                                                {levelDiff !== null && (
                                                                    <span
                                                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium tabular-nums ${levelDiff > 0
                                                                                ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                                                                : levelDiff < 0
                                                                                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                                                                                    : "bg-[var(--surface-muted)] text-[var(--text-hint)]"
                                                                            }`}
                                                                    >
                                                                        {levelDiff > 0 ? `+${levelDiff.toLocaleString()} L` : `${levelDiff.toLocaleString()} L`}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-[var(--text-hint)]">—</span>
                                                        )}
                                                    </div>

                                                    {/* Started by */}
                                                    <div className="col-span-2 min-w-0 pr-2">
                                                        {item.type === "Cycle" && item.cycle ? (
                                                            <div className="min-w-0 max-w-full">
                                                                <p className="font-medium text-[var(--foreground)]">
                                                                    {item.cycle.trigger}
                                                                </p>
                                                                {(item.cycle.schedule?.name || item.cycle.startedBy?.name) && (
                                                                    <p className="text-xs text-[var(--text-hint)] mt-0.5 truncate">
                                                                        {item.cycle.schedule?.name || item.cycle.startedBy?.name}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ) : (
                                                            <span className="text-[var(--text-hint)]">—</span>
                                                        )}
                                                    </div>

                                                    {/* Status */}
                                                    <div className="col-span-1 flex justify-end items-center">
                                                        {item.type === "Cycle" && item.cycle ? (
                                                            item.cycle.completed ? (
                                                                <Link
                                                                    href={`${baseDevicePath}/history/${item.cycle.id}`}
                                                                    className="inline-flex items-center gap-1 rounded-md bg-[var(--color-badge-active-bg)] hover:opacity-90 text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)] px-2.5 py-1 text-xs font-medium transition-opacity whitespace-nowrap"
                                                                    title="View cycle details"
                                                                >
                                                                    <span>Completed</span>
                                                                    <ChevronRight size={12} />
                                                                </Link>
                                                            ) : (
                                                                <div className="inline-flex flex-col items-end">
                                                                    <span className="inline-flex items-center rounded-md bg-[var(--color-badge-offline-bg)] text-[var(--color-badge-offline-text)] dark:bg-[var(--color-badge-offline-bg-dark)] dark:text-[var(--color-badge-offline-text-dark)] px-2.5 py-0.5 text-xs font-medium">
                                                                        Stopped
                                                                    </span>
                                                                    {item.cycle.stoppedReason && (
                                                                        <span className="text-[11px] text-[var(--text-hint)] mt-0.5 text-right">
                                                                            {item.cycle.stoppedReason}
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            )
                                                        ) : item.endedAt === null ? (
                                                            <span className="inline-flex items-center rounded-md bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)] px-2.5 py-0.5 text-xs font-medium">
                                                                Running
                                                            </span>
                                                        ) : (
                                                            <span className="text-xs font-medium text-[var(--text-hint)]">
                                                                Ended
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between pt-1 text-xs text-[var(--text-hint)]">
                    <span>
                        Showing page{" "}
                        <strong className="text-[var(--foreground)]">{data.page}</strong> of{" "}
                        <strong className="text-[var(--foreground)]">{data.totalPages}</strong> (
                        {data.totalCount} {data.totalCount === 1 ? "entry" : "entries"})
                    </span>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={page <= 1 || loading}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                            <ChevronLeft size={14} />
                            <span>Prev</span>
                        </button>
                        <button
                            type="button"
                            disabled={page >= data.totalPages || loading}
                            onClick={() => setPage((p) => p + 1)}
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
