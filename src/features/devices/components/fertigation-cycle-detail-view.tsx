"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    ArrowUpRight,
    ArrowDownRight,
    CheckCircle2,
    XCircle,
    RefreshCw,
    AlertCircle,
} from "lucide-react";
import { useFertigationCycleDetail } from "../hooks/use-fertigation-cycle-detail";
import { useDeviceById } from "../hooks/use-device-by-id";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import { formatFertigationCronHuman } from "../utils/fertigation-cron";
import DeviceBreadcrumb from "./device-breadcrumb";
import type {
    FertigationCycleFeed,
    FertigationCycleSeries,
    FertigationRecipe,
} from "../types/device";

interface FertigationCycleDetailViewProps {
    deviceId: number;
    cycleId: number;
}

function formatFeedLabel(feed: FertigationCycleFeed): string {
    if (feed.isDeleted) return "Deleted feed";
    if (!feed.area) return feed.feedType || `Feed #${feed.id}`;
    if (!feed.area.zoneName && !feed.area.blockName) return "Whole Farm";
    if (feed.area.zoneName && feed.area.blockName) {
        return `${feed.area.zoneName} › ${feed.area.blockName}`;
    }
    return feed.area.zoneName || feed.area.blockName || "Whole Farm";
}

function formatFeedTypeLabel(feedType: string | null): string {
    if (!feedType) return "";
    if (feedType === "Nft") return "NFT tank";
    if (feedType === "Feed") return "Feed tank";
    return feedType;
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

function formatDurationMinutes(startedAt: string, endedAt: string): string {
    const startMs = new Date(startedAt).getTime();
    const endMs = new Date(endedAt).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs < startMs) return "—";
    const totalSec = Math.floor((endMs - startMs) / 1000);
    if (totalSec < 60) return `${totalSec} sec`;
    const mins = Math.round(totalSec / 60);
    return `${mins} min`;
}

function formatFullDateTime(iso: string): string {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    });
}

function computeRecipeTargets(recipe: FertigationRecipe): {
    ecTargetNum: number | null;
    ecTargetLabel: string | null;
    phTargetLabel: string | null;
    primaryMode: string;
} {
    const firstNonPh = recipe.steps.find((s) => s.mode !== "Ph");
    const primaryMode = firstNonPh?.mode ?? recipe.steps[0]?.mode ?? "Ec";

    const ecSteps = recipe.steps.filter((s) => s.mode === "Ec" && s.value !== null);
    let ecTargetNum: number | null = null;
    let ecTargetLabel: string | null = null;
    if (ecSteps.length > 0) {
        const sum = Number(
            ecSteps.reduce((acc, s) => acc + (s.value ?? 0), 0).toFixed(2)
        );
        ecTargetNum = sum;
        ecTargetLabel = `Target EC ${sum} mS/cm`;
    } else if (recipe.finalEc !== null) {
        ecTargetNum = recipe.finalEc;
        ecTargetLabel = `Final EC ${recipe.finalEc} mS/cm`;
    }

    const phStep = recipe.steps.find((s) => s.mode === "Ph");
    const phTargetLabel =
        phStep && phStep.low !== null && phStep.high !== null
            ? `pH ${phStep.low} – ${phStep.high}`
            : null;

    return { ecTargetNum, ecTargetLabel, phTargetLabel, primaryMode };
}

function roleLabel(role: string): string {
    switch (role) {
        case "Ec":
            return "EC sensor";
        case "Ph":
            return "pH sensor";
        case "FeedLevel":
            return "Feed tank level";
        case "MixLevel":
            return "Mixing tank level";
        default:
            return role;
    }
}

function isLevelRole(role: string): boolean {
    return role === "FeedLevel" || role === "MixLevel";
}

function seriesStrokeColor(role: string, index: number): string {
    switch (role) {
        case "Ec":
            return index === 0 ? "#10B981" : "#059669";
        case "Ph":
            return "#004C4B";
        case "FeedLevel":
            return "#0F766E";
        case "MixLevel":
            return "#0284C7";
        default:
            return "#004C4B";
    }
}

function ChangeBadge({
    start,
    end,
    unit = "",
}: {
    start: number | null;
    end: number | null;
    unit?: string;
}) {
    if (start === null || end === null) {
        return <span className="text-gray-400">—</span>;
    }
    const diff = Number((end - start).toFixed(2));
    if (diff > 0) {
        return (
            <span className="inline-flex items-center rounded-md bg-[var(--color-primary)] text-white dark:bg-[var(--color-accent-mint)] dark:text-[#001A1A] px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums">
                +{diff.toLocaleString()}
                {unit}
            </span>
        );
    }
    if (diff < 0) {
        return (
            <span className="inline-flex items-center rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 px-2 py-0.5 text-[11px] font-mono font-semibold tabular-nums">
                {diff.toLocaleString()}
                {unit}
            </span>
        );
    }
    return (
        <span className="inline-flex items-center rounded-md bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
            0
        </span>
    );
}

function CombinedReadingsChart({
    readings,
    targetEc,
    setLevelLitres,
}: {
    readings: FertigationCycleSeries[];
    targetEc: number | null;
    setLevelLitres: number | null;
}) {
    const [hiddenKeys, setHiddenKeys] = useState<Record<string, boolean>>({});
    const [hoverXRatio, setHoverXRatio] = useState<number | null>(null);

    const chartWidth = 860;
    const chartHeight = 270;
    const padLeft = 42;
    const padRight = 56;
    const padTop = 18;
    const padBottom = 26;
    const innerW = chartWidth - padLeft - padRight;
    const innerH = chartHeight - padTop - padBottom;

    const {
        preparedSeries,
        leftTicks,
        rightTicks,
        hasLeftAxis,
        hasRightAxis,
        tMin,
        tMax,
        startTimeLabel,
        endTimeLabel,
        targetEcY,
        fillLevelY,
        has1mResolution,
    } = useMemo(() => {
        const allTimes: number[] = [];
        const leftVals: number[] = [];
        const rightVals: number[] = [];

        for (const s of readings) {
            const isLvl = isLevelRole(s.role);
            for (const p of s.points) {
                const t = new Date(p.time).getTime();
                if (!isNaN(t)) allTimes.push(t);
                if (p.value !== null && Number.isFinite(p.value)) {
                    if (isLvl) rightVals.push(p.value);
                    else leftVals.push(p.value);
                }
            }
        }

        if (targetEc !== null) leftVals.push(targetEc);
        if (setLevelLitres !== null) rightVals.push(setLevelLitres);

        const minT = allTimes.length > 0 ? Math.min(...allTimes) : 0;
        const maxT = allTimes.length > 0 ? Math.max(...allTimes) : 1;
        const tSpan = maxT > minT ? maxT - minT : 1;

        const leftMaxRaw = leftVals.length > 0 ? Math.max(...leftVals) : 8;
        const leftMax = Math.max(2, Math.ceil(leftMaxRaw / 2) * 2);
        const leftMin = 0;

        const rightMaxRaw = rightVals.length > 0 ? Math.max(...rightVals) : 2000;
        const stepR = rightMaxRaw <= 100 ? 25 : rightMaxRaw <= 500 ? 100 : 500;
        const rightMax = Math.max(stepR * 4, Math.ceil(rightMaxRaw / stepR) * stepR);
        const rightMin = 0;

        const lTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
            val: Number((leftMin + r * (leftMax - leftMin)).toFixed(1)),
            y: padTop + innerH - r * innerH,
        }));

        const rTicks = [0, 0.25, 0.5, 0.75, 1].map((r) => ({
            val: Math.round(rightMin + r * (rightMax - rightMin)),
            y: padTop + innerH - r * innerH,
        }));

        const prepared = readings.map((s, idx) => {
            const key = `${s.role}-${s.sensorId}`;
            const color = seriesStrokeColor(s.role, idx);
            const isLvl = isLevelRole(s.role);
            const yMin = isLvl ? rightMin : leftMin;
            const yMax = isLvl ? rightMax : leftMax;

            const coords = s.points.map((p) => {
                const t = new Date(p.time).getTime();
                const x = padLeft + ((t - minT) / tSpan) * innerW;
                const y =
                    p.value !== null
                        ? padTop + innerH - ((p.value - yMin) / (yMax - yMin || 1)) * innerH
                        : 0;
                return { x, y, t, value: p.value, time: p.time };
            });

            const paths: string[] = [];
            let cmd = "";
            for (const pt of coords) {
                if (pt.value === null) {
                    if (cmd) {
                        paths.push(cmd);
                        cmd = "";
                    }
                    continue;
                }
                cmd += !cmd
                    ? `M ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`
                    : ` L ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`;
            }
            if (cmd) paths.push(cmd);

            return { key, series: s, color, coords, paths };
        });

        const fmtShort = (ms: number) =>
            new Date(ms).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
            });

        const ecY =
            targetEc !== null && leftVals.length > 0
                ? padTop + innerH - ((targetEc - leftMin) / (leftMax - leftMin || 1)) * innerH
                : null;
        const fillY =
            setLevelLitres !== null && rightVals.length > 0
                ? padTop +
                innerH -
                ((setLevelLitres - rightMin) / (rightMax - rightMin || 1)) * innerH
                : null;

        return {
            preparedSeries: prepared,
            leftTicks: lTicks,
            rightTicks: rTicks,
            hasLeftAxis: leftVals.length > 0,
            hasRightAxis: rightVals.length > 0,
            tMin: minT,
            tMax: maxT,
            startTimeLabel: allTimes.length > 0 ? fmtShort(minT) : "",
            endTimeLabel: allTimes.length > 0 ? fmtShort(maxT) : "",
            targetEcY: ecY,
            fillLevelY: fillY,
            has1mResolution: readings.some((r) => r.resolution === "1m"),
        };
    }, [readings, targetEc, setLevelLitres, innerW, innerH]);

    const visibleSeries = preparedSeries.filter((s) => !hiddenKeys[s.key]);
    const hoverTimeMs =
        hoverXRatio !== null ? tMin + hoverXRatio * (tMax - tMin) : null;

    const hoveredPoints = useMemo(() => {
        if (hoverTimeMs === null) return [];
        return visibleSeries.map((s) => {
            let nearest: (typeof s.coords)[number] | null = null;
            let bestDist = Infinity;
            for (const pt of s.coords) {
                if (pt.value === null) continue;
                const d = Math.abs(pt.t - hoverTimeMs);
                if (d < bestDist) {
                    bestDist = d;
                    nearest = pt;
                }
            }
            return { key: s.key, series: s.series, color: s.color, point: nearest };
        });
    }, [hoverTimeMs, visibleSeries]);

    const updateHoverFromClientX = (clientX: number, rect: DOMRect) => {
        const relX = ((clientX - rect.left) / rect.width) * chartWidth;
        const ratio = Math.max(0, Math.min(1, (relX - padLeft) / innerW));
        setHoverXRatio(ratio);
    };

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        updateHoverFromClientX(e.clientX, e.currentTarget.getBoundingClientRect());
    };

    const handleTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
        const touch = e.touches[0];
        if (!touch) return;
        updateHoverFromClientX(touch.clientX, e.currentTarget.getBoundingClientRect());
    };

    return (
        <div className="space-y-3">
            <div className="relative w-full overflow-hidden">
                {/* Floating Hover / Tap Tooltip */}
                {hoverTimeMs !== null && hoveredPoints.length > 0 && (
                    <div
                        className="pointer-events-none absolute top-3 z-20 rounded-xl border border-gray-200 dark:border-gray-700 bg-white/95 dark:bg-[#18181B]/95 shadow-lg px-3.5 py-2.5 text-xs space-y-1"
                        style={{
                            left: `${Math.min(68, Math.max(6, (hoverXRatio ?? 0.5) * 78))}%`,
                        }}
                    >
                        <p className="font-semibold text-gray-800 dark:text-gray-100 tabular-nums">
                            {new Date(hoverTimeMs).toLocaleTimeString([], {
                                hour: "numeric",
                                minute: "2-digit",
                                second: "2-digit",
                            })}
                        </p>
                        {hoveredPoints.map(({ key, series, color, point }) => (
                            <div key={key} className="flex items-center justify-between gap-4">
                                <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                                    <span
                                        className="w-2 h-2 rounded-full shrink-0"
                                        style={{ backgroundColor: color }}
                                    />
                                    <span>{roleLabel(series.role)}</span>
                                </span>
                                <strong className="text-gray-900 dark:text-gray-100 tabular-nums">
                                    {point && point.value !== null
                                        ? `${point.value.toLocaleString()}${series.unit ? ` ${series.unit}` : ""}`
                                        : "—"}
                                </strong>
                            </div>
                        ))}
                    </div>
                )}

                <svg
                    role="img"
                    aria-label={`Fertigation cycle sensor readings chart from ${startTimeLabel || "start"} to ${endTimeLabel || "end"}`}
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    className="w-full h-60 sm:h-72 select-none touch-pan-y"
                    onMouseMove={handleMouseMove}
                    onMouseLeave={() => setHoverXRatio(null)}
                    onTouchStart={handleTouchMove}
                    onTouchMove={handleTouchMove}
                >
                    {/* Grid lines & Y-axis labels */}
                    {leftTicks.map((tick, idx) => (
                        <g key={idx}>
                            <line
                                x1={padLeft}
                                y1={tick.y}
                                x2={chartWidth - padRight}
                                y2={tick.y}
                                stroke="currentColor"
                                className="text-gray-100 dark:text-gray-800"
                            />
                            {hasLeftAxis && (
                                <text
                                    x={padLeft - 8}
                                    y={tick.y + 3}
                                    textAnchor="end"
                                    className="fill-gray-400 text-[10px]"
                                >
                                    {tick.val}
                                </text>
                            )}
                            {hasRightAxis && rightTicks[idx] && (
                                <text
                                    x={chartWidth - padRight + 8}
                                    y={tick.y + 3}
                                    textAnchor="start"
                                    className="fill-gray-400 text-[10px]"
                                >
                                    {rightTicks[idx].val.toLocaleString()} L
                                </text>
                            )}
                        </g>
                    ))}

                    {/* Dashed Target EC / Fill Level Lines */}
                    {targetEcY !== null && (
                        <line
                            x1={padLeft}
                            y1={targetEcY}
                            x2={chartWidth - padRight}
                            y2={targetEcY}
                            stroke="#10B981"
                            strokeOpacity="0.45"
                            strokeDasharray="4 4"
                        />
                    )}
                    {fillLevelY !== null && (
                        <line
                            x1={padLeft}
                            y1={fillLevelY}
                            x2={chartWidth - padRight}
                            y2={fillLevelY}
                            stroke="#0F766E"
                            strokeOpacity="0.45"
                            strokeDasharray="4 4"
                        />
                    )}

                    {/* X-axis start/end labels */}
                    <text x={padLeft} y={chartHeight - 6} textAnchor="start" className="fill-gray-400 text-[10px]">
                        {startTimeLabel}
                    </text>
                    <text
                        x={chartWidth - padRight}
                        y={chartHeight - 6}
                        textAnchor="end"
                        className="fill-gray-400 text-[10px]"
                    >
                        {endTimeLabel}
                    </text>

                    {/* Hover crosshair */}
                    {hoverXRatio !== null && (
                        <line
                            x1={padLeft + hoverXRatio * innerW}
                            y1={padTop}
                            x2={padLeft + hoverXRatio * innerW}
                            y2={padTop + innerH}
                            stroke="currentColor"
                            strokeDasharray="3 3"
                            className="text-gray-300 dark:text-gray-700"
                        />
                    )}

                    {/* Series paths */}
                    {visibleSeries.map((s) =>
                        s.paths.map((d, i) => (
                            <path
                                key={`${s.key}-${i}`}
                                d={d}
                                fill="none"
                                stroke={s.color}
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        ))
                    )}

                    {/* Points */}
                    {visibleSeries.map((s) =>
                        s.coords.map((pt, i) =>
                            pt.value !== null ? (
                                <circle
                                    key={`${s.key}-pt-${i}`}
                                    cx={pt.x}
                                    cy={pt.y}
                                    r={2.5}
                                    fill={s.color}
                                />
                            ) : null
                        )
                    )}

                    {/* Highlighted hover points */}
                    {hoveredPoints.map(({ key, color, point }) =>
                        point && point.value !== null ? (
                            <circle
                                key={`hover-${key}`}
                                cx={point.x}
                                cy={point.y}
                                r={4.5}
                                fill={color}
                                stroke="#ffffff"
                                strokeWidth="1.5"
                            />
                        ) : null
                    )}
                </svg>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-600 dark:text-gray-300">
                {preparedSeries.map((s) => {
                    const isHidden = !!hiddenKeys[s.key];
                    return (
                        <button
                            key={s.key}
                            type="button"
                            aria-pressed={!isHidden}
                            onClick={() =>
                                setHiddenKeys((prev) => ({ ...prev, [s.key]: !prev[s.key] }))
                            }
                            className={`inline-flex items-center gap-1.5 min-h-[28px] cursor-pointer transition touch-manipulation ${isHidden ? "opacity-40 line-through" : "hover:opacity-80"
                                }`}
                        >
                            <span
                                className="inline-block w-3 h-0.5 rounded-full"
                                style={{ backgroundColor: s.color }}
                            />
                            <span>
                                {roleLabel(s.series.role)}
                                {s.series.unit ? ` (${s.series.unit})` : ""}
                            </span>
                        </button>
                    );
                })}
                {(targetEc !== null || setLevelLitres !== null) && (
                    <span className="inline-flex items-center gap-1.5 text-gray-400">
                        <span>--- Dashed: target or fill level</span>
                    </span>
                )}
            </div>

            <p className="text-[11px] text-gray-400">
                {has1mResolution
                    ? "1-minute averages are shown for high-frequency sensors."
                    : "Each point is a saved reading."}
            </p>
        </div>
    );
}

export default function FertigationCycleDetailView({
    deviceId,
    cycleId,
}: FertigationCycleDetailViewProps) {
    const devicesBase = useDevicesBasePath();
    const baseDevicePath = `${devicesBase}/${deviceId}`;
    const { device } = useDeviceById(deviceId);

    const { cycle, readings, loading, error, refetch } =
        useFertigationCycleDetail(deviceId, cycleId);

    const targets = cycle?.recipe ? computeRecipeTargets(cycle.recipe) : null;

    return (
        <div className="space-y-6">
            {/* Top Route Breadcrumb Bar & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <DeviceBreadcrumb
                    deviceId={deviceId}
                    deviceName={device?.name}
                    farmId={device?.assignment?.farmId}
                    farmName={device?.assignment?.farmName}
                    trail={[
                        { label: "History", href: `${baseDevicePath}/history` },
                        { label: cycle ? formatFullDateTime(cycle.startedAt) : `Cycle #${cycleId}` },
                    ]}
                />


            </div>

            {error ? (
                <div
                    role="alert"
                    className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-red-600 dark:text-red-400"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <AlertCircle size={16} className="shrink-0" />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 dark:border-red-800 bg-white dark:bg-red-950/50 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/40 transition cursor-pointer shrink-0"
                    >
                        <RefreshCw size={12} />
                        <span>Retry</span>
                    </button>
                </div>
            ) : loading || !cycle ? (
                <div className="space-y-6" aria-busy="true" aria-label="Loading cycle details">
                    <div className="h-12 w-64 rounded-xl bg-gray-100 dark:bg-[#141417] animate-pulse" />
                    <div className="h-44 rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 animate-pulse" />
                    <div className="h-64 rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 animate-pulse" />
                </div>
            ) : (
                <>
                    {/* Hero Telemetry Banner + KPI Delta Strip */}
                    <div className="relative overflow-hidden rounded-3xl border border-[#004C4B]/15 dark:border-[#00E5A3]/15 bg-white dark:from-[#0D1E1B] dark:via-[#0D0D0D] dark:to-[#111715] p-5 sm:p-7 shadow-xs space-y-5">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="space-y-2 min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#004C4B]/75 dark:text-[#00E5A3]/80">
                                    Fertigation Cycle Report
                                </p>
                                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-gray-900 dark:text-gray-100 tabular-nums">
                                    {formatFullDateTime(cycle.startedAt)}
                                </h1>
                                <div className="flex flex-wrap items-center gap-2 text-xs pt-0.5">
                                    <span className="px-2.5 py-1 rounded-md font-medium bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]">
                                        {formatModeLabel(cycle.mode)}
                                    </span>
                                    <span className="px-2.5 py-1 rounded-md font-medium bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--foreground)]">
                                        {formatFeedLabel(cycle.feed)}
                                    </span>
                                    {cycle.completed ? (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md font-medium bg-[var(--color-primary)] text-white dark:bg-[var(--color-accent-mint)] dark:text-[#001A1A]">
                                            Completed
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md font-medium bg-[var(--color-badge-offline-bg)] text-[var(--color-badge-offline-text)] dark:bg-[var(--color-badge-offline-bg-dark)] dark:text-[var(--color-badge-offline-text-dark)]">
                                            Stopped{cycle.stoppedReason ? ` (${cycle.stoppedReason})` : ""}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* 4-Up KPI Delta Strip */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                                <div className="rounded-2xl bg-white/85 dark:bg-[#141A19]/90 border border-gray-200/80 dark:border-gray-800 px-3.5 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                        Duration
                                    </p>
                                    <p className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100 tabular-nums mt-0.5">
                                        {formatDurationMinutes(cycle.startedAt, cycle.endedAt)}
                                    </p>
                                </div>
                                <div className="rounded-2xl bg-white/85 dark:bg-[#141A19]/90 border border-gray-200/80 dark:border-gray-800 px-3.5 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                        EC Change
                                    </p>
                                    <ChangeBadge start={cycle.start.ec} end={cycle.end.ec} />
                                </div>
                                <div className="rounded-2xl bg-white/85 dark:bg-[#141A19]/90 border border-gray-200/80 dark:border-gray-800 px-3.5 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                        pH Change
                                    </p>
                                    <ChangeBadge start={cycle.start.ph} end={cycle.end.ph} />
                                </div>
                                <div className="rounded-2xl bg-white/85 dark:bg-[#141A19]/90 border border-gray-200/80 dark:border-gray-800 px-3.5 py-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                                        Tank Level
                                    </p>
                                    <ChangeBadge
                                        start={cycle.start.levelLitres}
                                        end={cycle.end.levelLitres}
                                        unit=" L"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Asymmetric 12-Column Telemetry Bento Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Primary Analytical Column (8 cols) */}
                        <div className="lg:col-span-8 space-y-6">
                            {/* Readings Chart Card */}
                            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 space-y-4 shadow-2xs">
                                <div className="flex items-center justify-between gap-2">
                                    <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                                        Readings
                                    </h2>
                                    <span className="text-[11px] font-medium text-gray-400">
                                        Sensor telemetry
                                    </span>
                                </div>

                                {readings === null ? (
                                    <div className="py-8 text-center text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                                        Readings are retained for 30 days. This cycle ended more than 30 days ago, so only start and end values are available.
                                    </div>
                                ) : readings.length === 0 ? (
                                    <div className="py-8 text-center text-xs sm:text-sm text-gray-400">
                                        No sensor readings were recorded during this cycle.
                                    </div>
                                ) : (
                                    <CombinedReadingsChart
                                        readings={readings}
                                        targetEc={targets?.ecTargetNum ?? null}
                                        setLevelLitres={cycle.setLevelLitres}
                                    />
                                )}
                            </div>

                            {/* Start and End Comparison Table Card */}
                            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 space-y-4 shadow-2xs">
                                <div>
                                    <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                                        Start and end
                                    </h2>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        What the fertigator measured at the start and the end of the cycle.
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                        <thead>
                                            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs font-semibold text-gray-500 dark:text-gray-400">
                                                <th className="py-2.5 pr-2 sm:pr-4" />
                                                <th className="py-2.5 px-2 sm:px-4 text-right">Start</th>
                                                <th className="py-2.5 px-2 sm:px-4 text-right">End</th>
                                                <th className="py-2.5 pl-2 sm:pl-4 text-right">Change</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                                            <tr>
                                                <td className="py-3 pr-2 sm:pr-4 font-semibold text-gray-900 dark:text-gray-100">
                                                    EC (mS/cm)
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.start.ec !== null ? cycle.start.ec : "—"}
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.end.ec !== null ? cycle.end.ec : "—"}
                                                </td>
                                                <td className="py-3 pl-2 sm:pl-4 text-right">
                                                    <ChangeBadge start={cycle.start.ec} end={cycle.end.ec} />
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-3 pr-2 sm:pr-4 font-semibold text-gray-900 dark:text-gray-100">
                                                    pH
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.start.ph !== null ? cycle.start.ph : "—"}
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.end.ph !== null ? cycle.end.ph : "—"}
                                                </td>
                                                <td className="py-3 pl-2 sm:pl-4 text-right">
                                                    <ChangeBadge start={cycle.start.ph} end={cycle.end.ph} />
                                                </td>
                                            </tr>
                                            <tr>
                                                <td className="py-3 pr-2 sm:pr-4 font-semibold text-gray-900 dark:text-gray-100">
                                                    Feed tank level
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.start.levelLitres !== null
                                                        ? `${cycle.start.levelLitres.toLocaleString()} L`
                                                        : "—"}
                                                </td>
                                                <td className="py-3 px-2 sm:px-4 text-right text-gray-800 dark:text-gray-200 tabular-nums">
                                                    {cycle.end.levelLitres !== null
                                                        ? `${cycle.end.levelLitres.toLocaleString()} L`
                                                        : "—"}
                                                </td>
                                                <td className="py-3 pl-2 sm:pl-4 text-right">
                                                    <ChangeBadge
                                                        start={cycle.start.levelLitres}
                                                        end={cycle.end.levelLitres}
                                                        unit=" L"
                                                    />
                                                </td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Metadata & Configuration Rail (4 cols) */}
                        <div className="lg:col-span-4 space-y-6">
                            {/* Cycle details */}
                            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 space-y-4 shadow-2xs">
                                <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                                    Cycle details
                                </h2>

                                <dl className="divide-y divide-gray-100 dark:divide-gray-800/80 text-xs sm:text-sm">
                                    <div className="py-2.5 first:pt-0 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Feed</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100">
                                            <span>{formatFeedLabel(cycle.feed)}</span>
                                            {!cycle.feed.isDeleted && cycle.feed.feedType && (
                                                <span className="block text-[11px] font-normal text-gray-400">
                                                    {formatFeedTypeLabel(cycle.feed.feedType)}
                                                </span>
                                            )}
                                        </dd>
                                    </div>

                                    <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Run</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100">
                                            {formatModeLabel(cycle.mode)}
                                        </dd>
                                    </div>

                                    <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Started by</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100">
                                            <span>{cycle.trigger}</span>
                                            {(cycle.schedule?.name || cycle.startedBy?.name) && (
                                                <span className="block text-[11px] font-normal text-gray-400">
                                                    {cycle.schedule?.name || cycle.startedBy?.name}
                                                </span>
                                            )}
                                        </dd>
                                    </div>

                                    <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Started</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                                            {formatFullDateTime(cycle.startedAt)}
                                        </dd>
                                    </div>

                                    <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Ended</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                                            {formatFullDateTime(cycle.endedAt)}
                                        </dd>
                                    </div>

                                    <div className="py-2.5 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Duration</dt>
                                        <dd className="text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                                            {formatDurationMinutes(cycle.startedAt, cycle.endedAt)}
                                        </dd>
                                    </div>

                                    {cycle.setLevelLitres !== null && (
                                        <div className="py-2.5 flex items-start justify-between gap-3">
                                            <dt className="text-gray-500 dark:text-gray-400 shrink-0">Fill to</dt>
                                            <dd className="text-right font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                                                {cycle.setLevelLitres.toLocaleString()} L
                                            </dd>
                                        </div>
                                    )}

                                    <div className="py-2.5 last:pb-0 flex items-start justify-between gap-3">
                                        <dt className="text-gray-500 dark:text-gray-400 shrink-0">Status</dt>
                                        <dd
                                            className={`inline-flex items-center gap-1 font-semibold ${cycle.completed
                                                ? "text-[#1E7E5A] dark:text-[#00E5A3]"
                                                : "text-red-600 dark:text-red-400"
                                                }`}
                                        >
                                            {cycle.completed ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                                            <span>
                                                {cycle.completed
                                                    ? "Completed"
                                                    : `Stopped${cycle.stoppedReason ? ` (${cycle.stoppedReason})` : ""}`}
                                            </span>
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            {cycle.recipe && (
                                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 space-y-3 shadow-2xs">
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                                            Recipe
                                        </h2>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                            Version active when the cycle started.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                            {cycle.recipe.name}
                                        </span>
                                        {targets && (
                                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]">
                                                {targets.primaryMode === "Ec"
                                                    ? "EC"
                                                    : targets.primaryMode === "Ph"
                                                        ? "pH"
                                                        : targets.primaryMode}
                                            </span>
                                        )}
                                    </div>

                                    {targets && (targets.ecTargetLabel || targets.phTargetLabel) && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                                            {[targets.ecTargetLabel, targets.phTargetLabel]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </p>
                                    )}

                                    <div className="space-y-1.5 text-xs text-gray-700 dark:text-gray-300 pt-1">
                                        {cycle.recipe.steps.map((step) => {
                                            const val =
                                                step.mode === "Ph"
                                                    ? `pH ${step.low ?? "—"} – ${step.high ?? "—"}`
                                                    : step.mode === "Ec"
                                                        ? `+${step.value ?? "—"} mS/cm`
                                                        : step.mode === "Rate"
                                                            ? `${step.value ?? "—"} ml/L`
                                                            : step.mode === "Ratio"
                                                                ? `1 : ${step.value ?? "—"}`
                                                                : `${step.value ?? "—"} s`;
                                            return (
                                                <div
                                                    key={step.number}
                                                    className="flex items-center justify-between gap-2 rounded-xl bg-gray-50/80 dark:bg-[#141417] px-3 py-2 tabular-nums"
                                                >
                                                    <span className="truncate">
                                                        <span className="text-gray-400 mr-1.5">{step.number}.</span>
                                                        <strong className="text-gray-900 dark:text-gray-100">
                                                            {step.mode === "Ph"
                                                                ? "Acid / Base Tanks"
                                                                : step.tank?.name ?? "Deleted Tank"}
                                                        </strong>
                                                    </span>
                                                    <span className="font-semibold text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                                                        {val}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {cycle.schedule && (
                                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 space-y-3 shadow-2xs">
                                    <div>
                                        <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-gray-100">
                                            Schedule
                                        </h2>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                            Schedule snapshot that triggered this cycle.
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                            {cycle.schedule.name}
                                        </span>
                                        {cycle.schedule.startWithDrain && (
                                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]">
                                                Drain first
                                            </span>
                                        )}
                                    </div>

                                    <p className="text-xs text-gray-500 dark:text-gray-400 tabular-nums">
                                        {formatFertigationCronHuman(cycle.schedule.cronExpression)} · Fill to{" "}
                                        {cycle.schedule.fillLevelLitres.toLocaleString()} L
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
