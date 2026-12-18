"use client";

import { useState, useMemo, useRef } from "react";
import { AlertCircle, ChevronDown, ZoomOut } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useDeviceClimateReadings } from "../hooks/use-device-climate-readings";
import type { ClimateReadingsMetric, SensorReadingPoint } from "../types/device";

interface ClimateHistoryCardProps {
    deviceId: number;
    isClimateDevice: boolean;
}

type HistoryPreset = "today" | "yesterday" | "24h" | "7d" | "30d" | "custom";

const METRIC_ORDER = [
    "AmbientTemperature",
    "RelativeHumidity",
    "Co2",
    "LightIntensity",
] as const;

const METRIC_SHORT_LABELS: Record<string, string> = {
    AmbientTemperature: "Temperature",
    RelativeHumidity: "Humidity",
    Co2: "CO₂",
    LightIntensity: "Light",
};

const OTHER_DASH_PATTERNS = ["1.5 3", "4 3", "8 3"] as const;

const RESOLUTION_LABELS: Record<string, string> = {
    "1m": "1-minute",
    "5m": "5-minute",
    "10m": "10-minute",
    "30m": "30-minute",
    "1h": "1-hour",
    "2h": "2-hour",
    "6h": "6-hour",
    "1d": "1-day",
};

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

function formatFarmLocalTime(date: Date): string {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}T${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
}

function formatValue(val: number | null | undefined, maxDecimals = 2): string {
    if (val === null || val === undefined || isNaN(val)) return "—";
    if (Math.abs(val) >= 1000) {
        return val.toLocaleString(undefined, { maximumFractionDigits: maxDecimals });
    }
    return Number(val.toFixed(maxDecimals)).toString();
}

function formatAxisTime(dateStr: string, multiDay: boolean): string {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    if (multiDay) {
        return d.toLocaleDateString([], { month: "short", day: "numeric" });
    }
    return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
}

function formatZoomRangeLabel(startStr: string, endStr: string): string {
    const s = new Date(startStr);
    const e = new Date(endStr);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return `${startStr} – ${endStr}`;
    const sameDay = s.toDateString() === e.toDateString();
    const datePart = s.toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
    const sTime = s.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
    const eTime = e.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
    if (sameDay) {
        return `${datePart}, ${sTime} – ${eTime}`;
    }
    const eDate = e.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
    return `${datePart} ${sTime} – ${eDate} ${eTime}`;
}

function computeMetricStats(points: SensorReadingPoint[]) {
    let min = Infinity;
    let max = -Infinity;
    let sum = 0;
    let count = 0;

    for (const pt of points) {
        const vMin = pt.min ?? pt.avg;
        const vMax = pt.max ?? pt.avg;
        const vAvg = pt.avg ?? pt.min;
        if (vMin !== null && vMin !== undefined && vMin < min) min = vMin;
        if (vMax !== null && vMax !== undefined && vMax > max) max = vMax;
        if (vAvg !== null && vAvg !== undefined) {
            sum += vAvg;
            count++;
        }
    }

    return {
        min: min !== Infinity ? min : null,
        max: max !== -Infinity ? max : null,
        avg: count > 0 ? sum / count : null,
    };
}

export default function ClimateHistoryCard({
    deviceId,
    isClimateDevice,
}: ClimateHistoryCardProps) {
    const todayStr = useMemo(() => toLocalDateInputValue(new Date()), []);
    const [preset, setPreset] = useState<HistoryPreset>("today");
    const [fromDate, setFromDate] = useState<string>(todayStr);
    const [toDate, setToDate] = useState<string>(todayStr);
    const [selectedType, setSelectedType] = useState<string>("AmbientTemperature");
    const [zoomRange, setZoomRange] = useState<[number, number] | null>(null);
    const [hoverIdx, setHoverIdx] = useState<number | null>(null);

    const svgRef = useRef<SVGSVGElement>(null);
    const dragRef = useRef<{
        active: boolean;
        startX: number;
        startRange: [number, number];
    } | null>(null);

    const dateRangeError = useMemo(() => {
        if (!fromDate || !toDate) return "Both From and To dates are required.";
        const fromMs = new Date(`${fromDate}T00:00:00`).getTime();
        const toMs = new Date(`${addDaysToDateInput(toDate, 1)}T00:00:00`).getTime();
        if (isNaN(fromMs) || isNaN(toMs)) return "Invalid date selection.";
        if (toMs <= fromMs) return "To date must be on or after From date.";
        const diffDays = (toMs - fromMs) / (1000 * 60 * 60 * 24);
        if (diffDays > 184) return "Date range cannot exceed 184 days.";
        return null;
    }, [fromDate, toDate]);

    const { fromQuery, toQuery } = useMemo(() => {
        if (preset === "24h") {
            const now = new Date();
            const past = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            return {
                fromQuery: formatFarmLocalTime(past),
                toQuery: formatFarmLocalTime(now),
            };
        }
        return {
            fromQuery: `${fromDate}T00:00:00`,
            toQuery: `${addDaysToDateInput(toDate, 1)}T00:00:00`,
        };
    }, [preset, fromDate, toDate]);

    const { readings, loading, error } = useDeviceClimateReadings(
        deviceId,
        isClimateDevice && !dateRangeError,
        fromQuery,
        toQuery
    );

    const handlePresetChange = (next: HistoryPreset) => {
        setPreset(next);
        setZoomRange(null);
        setHoverIdx(null);
        if (next === "today" || next === "24h") {
            setFromDate(todayStr);
            setToDate(todayStr);
        } else if (next === "yesterday") {
            const y = addDaysToDateInput(todayStr, -1);
            setFromDate(y);
            setToDate(y);
        } else if (next === "7d") {
            setFromDate(addDaysToDateInput(todayStr, -6));
            setToDate(todayStr);
        } else if (next === "30d") {
            setFromDate(addDaysToDateInput(todayStr, -29));
            setToDate(todayStr);
        }
    };

    const orderedMetrics = useMemo<ClimateReadingsMetric[]>(() => {
        const list = readings?.metrics || [];
        return [...list].sort((a, b) => {
            const ia = METRIC_ORDER.indexOf(a.sensorType as (typeof METRIC_ORDER)[number]);
            const ib = METRIC_ORDER.indexOf(b.sensorType as (typeof METRIC_ORDER)[number]);
            return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        });
    }, [readings]);

    const activeMetric = useMemo(() => {
        return (
            orderedMetrics.find((m) => m.sensorType === selectedType) ||
            orderedMetrics[0] ||
            null
        );
    }, [orderedMetrics, selectedType]);

    const totalPoints = useMemo(() => {
        let maxLen = 0;
        for (const m of orderedMetrics) {
            if ((m.average?.length ?? 0) > maxLen) {
                maxLen = m.average.length;
            }
        }
        return maxLen;
    }, [orderedMetrics]);

    const [visStart, visEnd] = useMemo<[number, number]>(() => {
        if (totalPoints === 0) return [0, 0];
        if (!zoomRange) return [0, totalPoints - 1];
        const s = Math.max(0, Math.min(zoomRange[0], totalPoints - 2));
        const e = Math.min(totalPoints - 1, Math.max(s + 1, zoomRange[1]));
        return [s, e];
    }, [zoomRange, totalPoints]);

    const isZoomed =
        zoomRange !== null && totalPoints > 2 && (visStart > 0 || visEnd < totalPoints - 1);

    const activeSlice = useMemo(() => {
        if (!activeMetric?.average?.length) return [];
        return activeMetric.average.slice(visStart, visEnd + 1);
    }, [activeMetric, visStart, visEnd]);

    const activeStats = useMemo(() => computeMetricStats(activeSlice), [activeSlice]);

    const chartWidth = 860;
    const chartHeight = 280;
    const pad = { top: 22, bottom: 30, left: 48, right: 16 };
    const innerW = chartWidth - pad.left - pad.right;
    const innerH = chartHeight - pad.top - pad.bottom;

    const {
        yTicks,
        xTicks,
        activeSegments,
        activeCoords,
        otherPaths,
        multiDay,
    } = useMemo(() => {
        const sliceLen = activeSlice.length;
        if (sliceLen < 2 || activeStats.min === null || activeStats.max === null) {
            return {
                yTicks: [],
                xTicks: [],
                activeSegments: [],
                activeCoords: [],
                otherPaths: [],
                multiDay: false,
            };
        }

        const firstTime = activeSlice[0]?.time;
        const lastTime = activeSlice[sliceLen - 1]?.time;
        const isMultiDay =
            Boolean(firstTime && lastTime) &&
            new Date(firstTime).toDateString() !== new Date(lastTime).toDateString();

        const rawMin = activeStats.min;
        const rawMax = activeStats.max;
        const effMin = rawMin === rawMax ? rawMin - 1 : rawMin;
        const effMax = rawMin === rawMax ? rawMax + 1 : rawMax;
        const range = effMax - effMin;

        const xForIdx = (i: number) =>
            pad.left + (i / Math.max(1, sliceLen - 1)) * innerW;
        const yForVal = (v: number) =>
            pad.top + innerH - ((v - effMin) / range) * innerH;

        const yTickArr = Array.from({ length: 4 }).map((_, idx) => {
            const ratio = idx / 3;
            const val = effMax - ratio * range;
            return {
                y: pad.top + ratio * innerH,
                label: formatAxisVal(val),
            };
        });

        function formatAxisVal(val: number): string {
            if (Math.abs(val) >= 100) return Math.round(val).toLocaleString();
            if (Math.abs(val) >= 10) return Number(val.toFixed(1)).toString();
            return Number(val.toFixed(2)).toString();
        }

        const xCount = Math.min(5, sliceLen);
        const xTickArr = Array.from({ length: xCount }).map((_, idx) => {
            const ptIdx = Math.round((idx / Math.max(1, xCount - 1)) * (sliceLen - 1));
            return {
                x: xForIdx(ptIdx),
                label: formatAxisTime(activeSlice[ptIdx].time, isMultiDay),
            };
        });

        // Build segments for active metric (band + avg line, breaking on null gaps)
        const segments: { bandD: string; lineD: string }[] = [];
        const coords: { idx: number; x: number; y: number }[] = [];
        let run: { x: number; yAvg: number; yMin: number; yMax: number }[] = [];

        const flushRun = () => {
            if (run.length === 0) return;
            const lineD = run
                .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yAvg.toFixed(1)}`)
                .join(" ");
            let bandD = "";
            if (run.length >= 2) {
                const top = run
                    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yMax.toFixed(1)}`)
                    .join(" ");
                const bot = [...run]
                    .reverse()
                    .map((p) => `L ${p.x.toFixed(1)} ${p.yMin.toFixed(1)}`)
                    .join(" ");
                bandD = `${top} ${bot} Z`;
            }
            segments.push({ bandD, lineD });
            run = [];
        };

        for (let i = 0; i < sliceLen; i++) {
            const pt = activeSlice[i];
            const vAvg = pt.avg ?? pt.min ?? pt.max;
            if (vAvg === null || vAvg === undefined) {
                flushRun();
                continue;
            }
            const x = xForIdx(i);
            const yAvg = yForVal(vAvg);
            const yMin = yForVal(pt.min ?? vAvg);
            const yMax = yForVal(pt.max ?? vAvg);
            run.push({ x, yAvg, yMin, yMax });
            coords.push({ idx: i, x, y: yAvg });
        }
        flushRun();

        // Build normalized grey shape paths for other metrics
        const others = orderedMetrics
            .filter((m) => m.sensorType !== activeMetric?.sensorType)
            .map((m, oIdx) => {
                const slice = (m.average || []).slice(visStart, visEnd + 1);
                const stats = computeMetricStats(slice);
                if (slice.length < 2 || stats.min === null || stats.max === null) {
                    return { sensorType: m.sensorType, paths: [], dash: OTHER_DASH_PATTERNS[oIdx % 3] };
                }
                const oMin = stats.min;
                const oMax = stats.max === stats.min ? stats.min + 1 : stats.max;
                const oRange = oMax - oMin;

                const paths: string[] = [];
                let cur: string[] = [];
                for (let i = 0; i < slice.length; i++) {
                    const pt = slice[i];
                    const v = pt.avg ?? pt.min ?? pt.max;
                    if (v === null || v === undefined) {
                        if (cur.length > 0) {
                            paths.push(cur.join(" "));
                            cur = [];
                        }
                        continue;
                    }
                    const x = pad.left + (i / Math.max(1, slice.length - 1)) * innerW;
                    const norm = (v - oMin) / oRange;
                    const y = pad.top + innerH - norm * innerH;
                    cur.push(`${cur.length === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`);
                }
                if (cur.length > 0) paths.push(cur.join(" "));
                return {
                    sensorType: m.sensorType,
                    paths,
                    dash: OTHER_DASH_PATTERNS[oIdx % 3],
                };
            });

        return {
            yTicks: yTickArr,
            xTicks: xTickArr,
            activeSegments: segments,
            activeCoords: coords,
            otherPaths: others,
            multiDay: isMultiDay,
        };
    }, [activeSlice, activeStats, orderedMetrics, activeMetric, visStart, visEnd, innerW, innerH, pad.left, pad.top]);

    const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
        if (totalPoints < 6) return;
        e.preventDefault();
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect) return;
        const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        const curLen = visEnd - visStart + 1;
        const zoomIn = e.deltaY < 0;
        const factor = zoomIn ? 0.75 : 1.35;
        const nextLen = Math.max(6, Math.min(totalPoints, Math.round(curLen * factor)));

        if (nextLen >= totalPoints) {
            setZoomRange(null);
            return;
        }

        const anchor = visStart + Math.round(relX * (curLen - 1));
        let nextStart = Math.round(anchor - relX * (nextLen - 1));
        nextStart = Math.max(0, Math.min(totalPoints - nextLen, nextStart));
        setZoomRange([nextStart, nextStart + nextLen - 1]);
    };

    const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!isZoomed) return;
        dragRef.current = {
            active: true,
            startX: e.clientX,
            startRange: [visStart, visEnd],
        };
    };

    const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect || activeSlice.length === 0) return;

        if (dragRef.current?.active) {
            const dx = e.clientX - dragRef.current.startX;
            const [s0, e0] = dragRef.current.startRange;
            const span = e0 - s0;
            const idxShift = Math.round((-dx / rect.width) * span);
            const nextS = Math.max(0, Math.min(totalPoints - 1 - span, s0 + idxShift));
            setZoomRange([nextS, nextS + span]);
            setHoverIdx(null);
            return;
        }

        const svgX = ((e.clientX - rect.left) / rect.width) * chartWidth;
        const ratio = Math.max(0, Math.min(1, (svgX - pad.left) / innerW));
        const idx = Math.round(ratio * Math.max(0, activeSlice.length - 1));
        setHoverIdx(idx);
    };

    const handleMouseUpOrLeave = () => {
        if (dragRef.current) {
            dragRef.current = null;
        }
    };

    const hoveredPoint =
        hoverIdx !== null && activeSlice[hoverIdx] ? activeSlice[hoverIdx] : null;
    const hoveredCoord =
        hoverIdx !== null
            ? activeCoords.find((c) => c.idx === hoverIdx) ?? null
            : null;

    const resolutionLabel = readings?.resolution
        ? RESOLUTION_LABELS[readings.resolution] || readings.resolution
        : "periodic";

    return (
        <section
            aria-labelledby="climate-history-heading"
            className="rounded-xl border border-[var(--card-border)] p-4 sm:p-5 bg-[var(--surface)] shadow-[var(--shadow-card)] space-y-4"
        >
            {/* Section Title & Subtitle */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                    <h2
                        id="climate-history-heading"
                        className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                    >
                        Climate history
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-hint)] mt-0.5">
                        Pick a type to see its real values; the other types are drawn in grey behind it, showing only their shape. Hover for every type&apos;s value.
                    </p>
                </div>

                {/* Filter Row: Preset + From + To */}
                <div className="flex flex-wrap items-end gap-2.5 w-full lg:w-auto shrink-0">
                <div className="relative w-full sm:w-auto">
                    <select
                        aria-label="Climate history range"
                        value={preset}
                        onChange={(e) => handlePresetChange(e.target.value as HistoryPreset)}
                        className="appearance-none w-full sm:w-auto h-10 pl-3.5 pr-9 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] text-sm font-medium text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none cursor-pointer"
                    >
                        <option value="today">Today</option>
                        <option value="yesterday">Yesterday</option>
                        <option value="24h">Last 24 hours</option>
                        <option value="7d">Last 7 days</option>
                        <option value="30d">Last 30 days</option>
                        <option value="custom">Custom range</option>
                    </select>
                    <ChevronDown
                        size={15}
                        className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[var(--text-hint)]"
                    />
                </div>

                <div className="flex-1 min-w-[135px] sm:flex-none">
                    <label
                        htmlFor="climate-from-date"
                        className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                    >
                        From
                    </label>
                    <input
                        id="climate-from-date"
                        type="date"
                        value={fromDate}
                        onChange={(e) => {
                            setPreset("custom");
                            setFromDate(e.target.value);
                            setZoomRange(null);
                        }}
                        className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none tabular-nums"
                    />
                </div>

                <div className="flex-1 min-w-[135px] sm:flex-none">
                    <label
                        htmlFor="climate-to-date"
                        className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                    >
                        To
                    </label>
                    <input
                        id="climate-to-date"
                        type="date"
                        value={toDate}
                        onChange={(e) => {
                            setPreset("custom");
                            setToDate(e.target.value);
                            setZoomRange(null);
                        }}
                        className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none tabular-nums"
                    />
                </div>
                </div>
            </div>

            {dateRangeError && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-center gap-2 text-xs text-red-600 dark:text-red-400">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{dateRangeError}</span>
                </div>
            )}

            {/* Inner History Chart Container */}
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-4">
                {loading && !readings ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-9 w-40 rounded-lg" />
                            ))}
                        </div>
                        <Skeleton className="h-64 w-full rounded-xl" />
                    </div>
                ) : error && !readings ? (
                    <div className="py-12 text-center text-sm text-red-500">{error}</div>
                ) : (
                    <>
                        {/* Metric Selector Pills + Summary Stats */}
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-2">
                                {orderedMetrics.map((m, idx) => {
                                    const isActive = m.sensorType === activeMetric?.sensorType;
                                    const mStats = computeMetricStats(m.average || []);
                                    const label =
                                        METRIC_SHORT_LABELS[m.sensorType] || m.displayName;
                                    const rangeText =
                                        mStats.min !== null && mStats.max !== null
                                            ? `${formatValue(mStats.min, 1)}–${formatValue(mStats.max, 1)}${m.unit ? ` ${m.unit}` : ""}`
                                            : "No data";

                                    return (
                                        <button
                                            key={m.sensorType}
                                            type="button"
                                            onClick={() => setSelectedType(m.sensorType)}
                                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                                                isActive
                                                    ? "border-[var(--foreground)]/40 bg-[var(--surface-muted)] text-[var(--foreground)] font-semibold shadow-2xs"
                                                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                            }`}
                                        >
                                            <span
                                                className={`inline-block w-3.5 h-0.5 shrink-0 ${
                                                    isActive
                                                        ? "bg-amber-600 dark:bg-amber-400"
                                                        : idx % 2 === 0
                                                            ? "border-t-2 border-dotted border-gray-400"
                                                            : "border-t-2 border-dashed border-gray-400"
                                                }`}
                                            />
                                            <span>{label}</span>
                                            <span className="font-mono text-[11px] opacity-80">
                                                {rangeText}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Selected Metric Stats */}
                            <div className="flex items-center gap-5 shrink-0">
                                <div>
                                    <p className="text-[11px] text-[var(--text-hint)]">Lowest</p>
                                    <p className="text-sm font-semibold font-mono tabular-nums text-[var(--foreground)]">
                                        {formatValue(activeStats.min, 2)}
                                        {activeMetric?.unit ? ` ${activeMetric.unit}` : ""}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] text-[var(--text-hint)]">Average</p>
                                    <p className="text-sm font-semibold font-mono tabular-nums text-[var(--foreground)]">
                                        {formatValue(activeStats.avg, 2)}
                                        {activeMetric?.unit ? ` ${activeMetric.unit}` : ""}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[11px] text-[var(--text-hint)]">Highest</p>
                                    <p className="text-sm font-semibold font-mono tabular-nums text-[var(--foreground)]">
                                        {formatValue(activeStats.max, 2)}
                                        {activeMetric?.unit ? ` ${activeMetric.unit}` : ""}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Zoomed-in Row */}
                        {isZoomed && activeSlice.length >= 2 && (
                            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-hint)]">
                                <span>
                                    Zoomed in:{" "}
                                    {formatZoomRangeLabel(
                                        activeSlice[0].time,
                                        activeSlice[activeSlice.length - 1].time
                                    )}
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setZoomRange(null)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                                >
                                    <ZoomOut size={13} />
                                    Reset zoom
                                </button>
                            </div>
                        )}

                        {/* Legend */}
                        <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-hint)]">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-3.5 h-0.5 bg-amber-600 dark:bg-amber-400 inline-block" />
                                Average
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-3 h-2.5 rounded-xs bg-amber-500/20 inline-block" />
                                Lowest – highest
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-3.5 h-0.5 bg-gray-400/70 inline-block" />
                                Other types (shape only)
                            </span>
                        </div>

                        {/* SVG Chart */}
                        {activeSlice.length < 2 || activeStats.min === null ? (
                            <div className="py-20 text-center text-sm text-[var(--text-hint)]">
                                No climate history recorded in the selected time range.
                            </div>
                        ) : (
                            <div className="relative">
                                <div className="h-52 sm:h-72 w-full">
                                    <svg
                                        ref={svgRef}
                                        viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                                        onWheel={handleWheel}
                                        onMouseDown={handleMouseDown}
                                        onMouseMove={handleMouseMove}
                                        onMouseUp={handleMouseUpOrLeave}
                                        onMouseLeave={() => {
                                            handleMouseUpOrLeave();
                                            setHoverIdx(null);
                                        }}
                                        className={`w-full h-full overflow-visible select-none ${
                                            isZoomed ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"
                                        }`}
                                        preserveAspectRatio="none"
                                    >
                                        {/* Unit Label */}
                                        {activeMetric?.unit && (
                                            <text
                                                x={pad.left - 8}
                                                y={pad.top - 8}
                                                textAnchor="end"
                                                className="fill-[var(--text-hint)] text-[10px] font-mono"
                                            >
                                                {activeMetric.unit}
                                            </text>
                                        )}

                                        {/* Y Gridlines & Labels */}
                                        {yTicks.map((tick, idx) => (
                                            <g key={idx}>
                                                <line
                                                    x1={pad.left}
                                                    y1={tick.y}
                                                    x2={chartWidth - pad.right}
                                                    y2={tick.y}
                                                    stroke="currentColor"
                                                    className="text-[var(--border)]"
                                                    strokeWidth="1"
                                                />
                                                <text
                                                    x={pad.left - 8}
                                                    y={tick.y + 4}
                                                    textAnchor="end"
                                                    className="fill-[var(--text-hint)] text-[11px] font-mono"
                                                >
                                                    {tick.label}
                                                </text>
                                            </g>
                                        ))}

                                        {/* X Axis Labels */}
                                        {xTicks.map((tick, idx) => (
                                            <text
                                                key={idx}
                                                x={tick.x}
                                                y={chartHeight - 6}
                                                textAnchor={
                                                    idx === 0
                                                        ? "start"
                                                        : idx === xTicks.length - 1
                                                            ? "end"
                                                            : "middle"
                                                }
                                                className="fill-[var(--text-hint)] text-[11px] font-mono"
                                            >
                                                {tick.label}
                                            </text>
                                        ))}

                                        {/* Other Types (Grey Normalized Shape Lines) */}
                                        {otherPaths.map((other) =>
                                            other.paths.map((d, pIdx) => (
                                                <path
                                                    key={`${other.sensorType}-${pIdx}`}
                                                    d={d}
                                                    fill="none"
                                                    strokeWidth="1.25"
                                                    strokeDasharray={other.dash}
                                                    className="stroke-gray-400/65 dark:stroke-gray-500/55"
                                                />
                                            ))
                                        )}

                                        {/* Active Metric Band & Line */}
                                        {activeSegments.map((seg, sIdx) => (
                                            <g key={sIdx}>
                                                {seg.bandD && (
                                                    <path
                                                        d={seg.bandD}
                                                        className="fill-amber-500/18 dark:fill-amber-400/15"
                                                    />
                                                )}
                                                <path
                                                    d={seg.lineD}
                                                    fill="none"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className="stroke-amber-600 dark:stroke-amber-400"
                                                />
                                            </g>
                                        ))}

                                        {/* Hover Crosshair */}
                                        {hoveredCoord && (
                                            <g className="pointer-events-none">
                                                <line
                                                    x1={hoveredCoord.x}
                                                    y1={pad.top}
                                                    x2={hoveredCoord.x}
                                                    y2={chartHeight - pad.bottom}
                                                    stroke="currentColor"
                                                    className="text-[var(--border)]"
                                                    strokeWidth="1"
                                                />
                                                <circle
                                                    cx={hoveredCoord.x}
                                                    cy={hoveredCoord.y}
                                                    r="4.5"
                                                    className="fill-amber-600 dark:fill-amber-400 stroke-[var(--surface)] stroke-2"
                                                />
                                            </g>
                                        )}
                                    </svg>
                                </div>

                                {/* Hover Tooltip Showing Every Type's Value */}
                                {hoveredPoint && hoveredCoord && hoverIdx !== null && (
                                    <div
                                        style={{
                                            left: `${(hoveredCoord.x / chartWidth) * 100}%`,
                                            top: `${Math.max(10, Math.min(60, (hoveredCoord.y / chartHeight) * 100))}%`,
                                            transform:
                                                hoveredCoord.x > chartWidth * 0.65
                                                    ? "translate(-105%, -50%)"
                                                    : "translate(12px, -50%)",
                                        }}
                                        className="pointer-events-none absolute z-20 min-w-[195px] rounded-lg border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-md text-xs space-y-1.5"
                                    >
                                        <p className="font-semibold text-[var(--foreground)]">
                                            {formatAxisTime(hoveredPoint.time, multiDay)}
                                        </p>
                                        <div className="space-y-1">
                                            {orderedMetrics.map((m) => {
                                                const pt = m.average?.[visStart + hoverIdx];
                                                const val = pt?.avg ?? pt?.min ?? pt?.max ?? null;
                                                const label =
                                                    METRIC_SHORT_LABELS[m.sensorType] || m.displayName;
                                                const isSel = m.sensorType === activeMetric?.sensorType;
                                                return (
                                                    <div
                                                        key={m.sensorType}
                                                        className={`flex items-center justify-between gap-4 ${
                                                            isSel
                                                                ? "font-semibold text-[var(--foreground)]"
                                                                : "text-[var(--text-hint)]"
                                                        }`}
                                                    >
                                                        <span>{label}</span>
                                                        <span className="font-mono">
                                                            {formatValue(val, 2)}
                                                            {m.unit ? ` ${m.unit}` : ""}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Footer */}
                        <p className="text-xs text-[var(--text-hint)]">
                            Each point is a {resolutionLabel} average. Scroll on the chart to zoom; drag to move along.
                        </p>
                    </>
                )}
            </div>
        </section>
    );
}
