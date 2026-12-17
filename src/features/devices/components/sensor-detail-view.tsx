"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
    Activity,
    ArrowLeft,
    Calendar,
    Clock,
    TrendingUp,
    RefreshCw,
    AlertCircle,
    ChevronRight,
    ChevronDown,
    Cpu,
    MapPin,
    BarChart2,
    Sliders,
    Layers,
} from "lucide-react";
import type { Sensor, SensorType, SensorReadings, SensorReadingPoint, DeviceDetails } from "../types/device";
import type { DeviceLive } from "../types/live.types";
import { getSensorReadings, getDeviceById, getSensorTypes } from "../services/device-service";
import { useLiveDevice } from "../hooks/use-live-device";
import DeviceBreadcrumb from "./device-breadcrumb";
import { useDevicesBasePath } from "../hooks/use-devices-base-path";
import { Skeleton } from "@/components/ui/skeleton";

interface SensorDetailViewProps {
    sensorId: number;
    deviceId?: number;
}

type TimeRangeOption = "live" | "24h" | "7d" | "30d" | "custom";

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

function padZero(n: number): string {
    return String(n).padStart(2, "0");
}

function formatFarmLocalTime(date: Date): string {
    const yyyy = date.getFullYear();
    const mm = padZero(date.getMonth() + 1);
    const dd = padZero(date.getDate());
    const hh = padZero(date.getHours());
    const min = padZero(date.getMinutes());
    const ss = padZero(date.getSeconds());
    return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`;
}

function formatDisplayTime(dateStr: string): string {
    try {
        const d = new Date(dateStr);
        return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
    } catch {
        return dateStr;
    }
}

function formatFullDisplayDate(dateStr: string): string {
    try {
        const d = new Date(dateStr);
        return d.toLocaleDateString([], {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    } catch {
        return dateStr;
    }
}

export default function SensorDetailView({ sensorId, deviceId }: SensorDetailViewProps) {
    const router = useRouter();

    const [device, setDevice] = useState<DeviceDetails | null>(null);
    const [sensorTypes, setSensorTypes] = useState<SensorType[]>([]);
    const todayStr = useMemo(() => toLocalDateInputValue(new Date()), []);
    const [selectedRange, setSelectedRange] = useState<TimeRangeOption>("24h");
    const [fromDate, setFromDate] = useState(() => addDaysToDateInput(todayStr, -1));
    const [toDate, setToDate] = useState(todayStr);
    const [readingsData, setReadingsData] = useState<SensorReadings | null>(null);
    const [loadingReadings, setLoadingReadings] = useState(false);
    const [loadingDevice, setLoadingDevice] = useState(!!deviceId);
    const [error, setError] = useState<string | null>(null);
    const [liveStatus, setLiveStatus] = useState<string | null>(null);
    const [liveLastSeenAt, setLiveLastSeenAt] = useState<string | null>(null);
    const [liveCurrentValue, setLiveCurrentValue] = useState<number | null | undefined>(undefined);
    const [hoveredCoord, setHoveredCoord] = useState<{
        x: number;
        y: number;
        point: SensorReadingPoint;
    } | null>(null);
    const chartSvgRef = useRef<SVGSVGElement>(null);

    const cacheRef = useRef<Record<string, SensorReadings>>({});

    // Load device and sensor types metadata
    useEffect(() => {
        let isMounted = true;

        getSensorTypes()
            .then((types) => {
                if (isMounted) setSensorTypes(types);
            })
            .catch(() => { });

        if (deviceId) {
            setLoadingDevice(true);
            getDeviceById(deviceId)
                .then((dev) => {
                    if (isMounted) {
                        setDevice(dev);
                        setLoadingDevice(false);
                    }
                })
                .catch(() => {
                    if (isMounted) setLoadingDevice(false);
                });
        }

        return () => {
            isMounted = false;
        };
    }, [deviceId]);

    // Find the sensor inside device (if available)
    const currentSensor: Sensor | null = useMemo(() => {
        if (!device) return null;
        return device.sensors.find((s) => s.id === sensorId) || null;
    }, [device, sensorId]);

    const sensorTypeInfo = useMemo(() => {
        if (!currentSensor) return null;
        return sensorTypes.find((t) => t.sensorType === currentSensor.sensorType) || null;
    }, [currentSensor, sensorTypes]);

    const displayName = sensorTypeInfo?.displayName || currentSensor?.sensorType || "Sensor";
    const displayUnit = currentSensor?.unit || sensorTypeInfo?.unit || "";

    const dateRangeError = useMemo(() => {
        if (selectedRange !== "custom") return null;
        if (!fromDate || !toDate) return "Both From and To dates are required.";
        const fromMs = new Date(`${fromDate}T00:00:00`).getTime();
        const toMs = new Date(`${addDaysToDateInput(toDate, 1)}T00:00:00`).getTime();
        if (isNaN(fromMs) || isNaN(toMs)) return "Invalid date selection.";
        if (toMs <= fromMs) return "To date must be on or after From date.";
        return null;
    }, [selectedRange, fromDate, toDate]);

    const handleRangePreset = (range: TimeRangeOption) => {
        setSelectedRange(range);
        if (range === "live") {
            setToDate(todayStr);
            setFromDate(todayStr);
        } else if (range === "24h") {
            setToDate(todayStr);
            setFromDate(addDaysToDateInput(todayStr, -1));
        } else if (range === "7d") {
            setToDate(todayStr);
            setFromDate(addDaysToDateInput(todayStr, -6));
        } else if (range === "30d") {
            setToDate(todayStr);
            setFromDate(addDaysToDateInput(todayStr, -29));
        }
    };

    // Fetch sensor readings
    const fetchReadings = useCallback(
        async (range: TimeRangeOption, force: boolean = false) => {
            if (range === "custom" && dateRangeError) {
                return;
            }

            const cacheKey =
                range === "custom"
                    ? `${sensorId}-custom-${fromDate}-${toDate}`
                    : `${sensorId}-${range}`;
            if (range !== "live" && !force && cacheRef.current[cacheKey]) {
                setReadingsData(cacheRef.current[cacheKey]);
                setLoadingReadings(false);
                setError(null);
                return;
            }

            setLoadingReadings(true);
            setError(null);

            try {
                let from: string;
                let to: string;

                if (range === "custom") {
                    from = `${fromDate}T00:00:00`;
                    to = `${addDaysToDateInput(toDate, 1)}T00:00:00`;
                } else {
                    const now = new Date();
                    let fromStart: Date;
                    if (range === "live") {
                        fromStart = new Date(now.getTime() - 60 * 60 * 1000);
                    } else if (range === "24h") {
                        fromStart = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                    } else if (range === "7d") {
                        fromStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    } else {
                        fromStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                    }

                    from = formatFarmLocalTime(fromStart);
                    to = formatFarmLocalTime(now);
                }

                const data = await getSensorReadings(sensorId, from, to);
                if (range !== "live") {
                    cacheRef.current[cacheKey] = data;
                }
                setReadingsData(data);
            } catch (err: any) {
                setError(err.message || "Failed to load sensor readings.");
            } finally {
                setLoadingReadings(false);
            }
        },
        [sensorId, fromDate, toDate, dateRangeError]
    );

    useEffect(() => {
        fetchReadings(selectedRange);
    }, [selectedRange, fromDate, toDate, fetchReadings]);

    const effectiveDeviceId = deviceId ?? device?.id ?? null;

    const handleDeviceLive = useCallback(
        (payload: DeviceLive) => {
            setLiveStatus(payload.status);
            setLiveLastSeenAt(payload.lastSeenAt);

            const sensorLive = payload.sensors?.find((s) => s.id === sensorId);
            if (sensorLive) {
                setLiveCurrentValue(sensorLive.value);
            } else if (payload.status !== "Online") {
                setLiveCurrentValue(null);
            }

            if (selectedRange === "live" && sensorLive) {
                const timestamp = payload.lastSeenAt || formatFarmLocalTime(new Date());
                const latestMs = new Date(timestamp).getTime();
                const cutoffMs = !isNaN(latestMs) ? latestMs - 60 * 60 * 1000 : null;

                setReadingsData((prev) => {
                    if (!prev) return prev;
                    const newPoint: SensorReadingPoint = {
                        time: timestamp,
                        avg: sensorLive.value,
                        min: sensorLive.value,
                        max: sensorLive.value,
                    };
                    const existing = prev.points || [];
                    const lastExisting = existing[existing.length - 1];
                    const updatedPoints =
                        lastExisting && lastExisting.time === timestamp
                            ? [...existing.slice(0, -1), newPoint]
                            : [...existing, newPoint];

                    const trimmedPoints =
                        cutoffMs !== null
                            ? updatedPoints.filter((pt) => {
                                  const t = new Date(pt.time).getTime();
                                  return isNaN(t) || t >= cutoffMs;
                              })
                            : updatedPoints;

                    return {
                        ...prev,
                        to: timestamp,
                        points: trimmedPoints,
                    };
                });
            }
        },
        [sensorId, selectedRange]
    );

    const handleLiveReload = useCallback(() => {
        if (effectiveDeviceId) {
            getDeviceById(effectiveDeviceId)
                .then((dev) => setDevice(dev))
                .catch((err) => {
                    setDevice(null);
                    setError(err instanceof Error ? err.message : "Device not found.");
                });
        }
        void fetchReadings(selectedRange, true);
    }, [effectiveDeviceId, fetchReadings, selectedRange]);

    const handleDeviceRemoved = useCallback(() => {
        setDevice(null);
        setReadingsData(null);
        if (effectiveDeviceId) {
            getDeviceById(effectiveDeviceId)
                .then((dev) => setDevice(dev))
                .catch((err) => {
                    setError(err instanceof Error ? err.message : "Device not found.");
                });
        } else {
            setError("Device not found.");
        }
    }, [effectiveDeviceId]);

    const { connectionState: liveConnectionState } = useLiveDevice({
        deviceId: effectiveDeviceId,
        enabled: Boolean(effectiveDeviceId),
        onDeviceLive: handleDeviceLive,
        onDeviceRemoved: handleDeviceRemoved,
        onReconnected: handleLiveReload,
    });

    const effectiveStatus = liveStatus ?? device?.status ?? null;
    const effectiveLastSeenAt = liveLastSeenAt ?? device?.lastSeenAt ?? null;
    const effectiveCurrentValue =
        liveCurrentValue !== undefined ? liveCurrentValue : currentSensor?.value;

    // Extract valid points & stats
    const { validPoints, minVal, maxVal, avgVal, latestPoint } = useMemo(() => {
        const points = readingsData?.points || [];
        const valid = points.filter(
            (p) => p.avg !== null || p.min !== null || p.max !== null
        );

        if (valid.length === 0) {
            return {
                validPoints: [],
                minVal: null,
                maxVal: null,
                avgVal: null,
                latestPoint: null,
            };
        }

        let min = Infinity;
        let max = -Infinity;
        let sum = 0;
        let count = 0;

        for (const p of valid) {
            const vMin = p.min ?? p.avg;
            const vMax = p.max ?? p.avg;
            const vAvg = p.avg ?? p.min;

            if (vMin !== null && vMin !== undefined && vMin < min) min = vMin;
            if (vMax !== null && vMax !== undefined && vMax > max) max = vMax;
            if (vAvg !== null && vAvg !== undefined) {
                sum += vAvg;
                count++;
            }
        }

        const avg = count > 0 ? sum / count : null;
        const latest = valid[valid.length - 1];

        return {
            validPoints: valid,
            minVal: min !== Infinity ? min : null,
            maxVal: max !== -Infinity ? max : null,
            avgVal: avg,
            latestPoint: latest,
        };
    }, [readingsData]);

    // Build SVG paths for the main chart (min-max band + average line + axis ticks)
    const {
        svgPaths,
        chartWidth,
        chartHeight,
        chartPadding,
        coordinates,
        yTicks,
        xTicks,
    } = useMemo(() => {
        const width = 820;
        const height = 270;
        const padding = { top: 16, bottom: 28, left: 46, right: 16 };
        const innerWidth = width - padding.left - padding.right;
        const innerHeight = height - padding.top - padding.bottom;

        const points = readingsData?.points || [];
        if (points.length < 2 || minVal === null || maxVal === null) {
            return {
                svgPaths: [],
                chartWidth: width,
                chartHeight: height,
                chartPadding: padding,
                coordinates: [],
                yTicks: [],
                xTicks: [],
            };
        }

        const effectiveMin = minVal === maxVal ? minVal - 1 : minVal;
        const effectiveMax = minVal === maxVal ? maxVal + 1 : maxVal;
        const range = effectiveMax - effectiveMin;

        const yForValue = (v: number) =>
            padding.top + innerHeight - ((v - effectiveMin) / range) * innerHeight;

        const segments: {
            x: number;
            yAvg: number;
            yMin: number;
            yMax: number;
            point: SensorReadingPoint;
        }[][] = [];
        let currentSegment: {
            x: number;
            yAvg: number;
            yMin: number;
            yMax: number;
            point: SensorReadingPoint;
        }[] = [];
        const allCoords: { x: number; y: number; point: SensorReadingPoint }[] = [];

        points.forEach((p, idx) => {
            const isNull = p.avg === null && p.min === null && p.max === null;
            if (isNull) {
                if (currentSegment.length > 0) {
                    segments.push(currentSegment);
                    currentSegment = [];
                }
            } else {
                const avgV = p.avg ?? p.min ?? p.max ?? effectiveMin;
                const minV = p.min ?? avgV;
                const maxV = p.max ?? avgV;
                const x = padding.left + (idx / (points.length - 1)) * innerWidth;
                const yAvg = yForValue(avgV);
                const yMin = yForValue(minV);
                const yMax = yForValue(maxV);
                currentSegment.push({ x, yAvg, yMin, yMax, point: p });
                allCoords.push({ x, y: yAvg, point: p });
            }
        });

        if (currentSegment.length > 0) {
            segments.push(currentSegment);
        }

        const paths = segments.map((seg) => {
            if (seg.length === 1) {
                const pt = seg[0];
                return {
                    lineD: `M ${pt.x.toFixed(1)} ${pt.yAvg.toFixed(1)} m -3, 0 a 3,3 0 1,0 6,0 a 3,3 0 1,0 -6,0`,
                    bandD: "",
                };
            }
            const lineD = seg.reduce(
                (acc, pt, i) => `${acc} ${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.yAvg.toFixed(1)}`,
                ""
            );
            const topEdge = seg.reduce(
                (acc, pt, i) => `${acc} ${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.yMax.toFixed(1)}`,
                ""
            );
            const bottomEdge = [...seg]
                .reverse()
                .reduce(
                    (acc, pt) => `${acc} L ${pt.x.toFixed(1)} ${pt.yMin.toFixed(1)}`,
                    ""
                );
            const bandD = `${topEdge} ${bottomEdge} Z`;

            return { lineD, bandD };
        });

        const yTickCount = 4;
        const computedYTicks = Array.from({ length: yTickCount }, (_, i) => {
            const ratio = i / (yTickCount - 1);
            const val = effectiveMax - ratio * range;
            return {
                y: padding.top + ratio * innerHeight,
                label: Number(val.toFixed(1)).toString(),
            };
        });

        const xTickCount = Math.min(6, points.length);
        const computedXTicks = Array.from({ length: xTickCount }, (_, i) => {
            const idx = Math.round((i / Math.max(1, xTickCount - 1)) * (points.length - 1));
            const pt = points[idx];
            const x = padding.left + (idx / (points.length - 1)) * innerWidth;
            return {
                x,
                label: pt?.time ? formatDisplayTime(pt.time) : "",
            };
        });

        return {
            svgPaths: paths,
            chartWidth: width,
            chartHeight: height,
            chartPadding: padding,
            coordinates: allCoords,
            yTicks: computedYTicks,
            xTicks: computedXTicks,
        };
    }, [readingsData, minVal, maxVal]);

    const handleChartMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
        if (!chartSvgRef.current || coordinates.length === 0) return;
        const rect = chartSvgRef.current.getBoundingClientRect();
        if (rect.width <= 0) return;
        const relX = ((e.clientX - rect.left) / rect.width) * chartWidth;
        let nearest = coordinates[0];
        let bestDist = Math.abs(relX - nearest.x);
        for (let i = 1; i < coordinates.length; i++) {
            const d = Math.abs(relX - coordinates[i].x);
            if (d < bestDist) {
                bestDist = d;
                nearest = coordinates[i];
            }
        }
        setHoveredCoord(nearest);
    };

    const devicesBase = useDevicesBasePath();
    const backUrl = deviceId ? `${devicesBase}/${deviceId}` : devicesBase;

    return (
        <div className="space-y-6 pb-10">
            {/* Top Bar: Breadcrumb + Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <DeviceBreadcrumb
                    deviceId={device?.id}
                    deviceName={device?.name}
                    farmId={device?.assignment?.farmId}
                    farmName={device?.assignment?.farmName}
                    trail={[{ label: currentSensor?.name || `Sensor #${sensorId}` }]}
                />

                {/* <button
                    type="button"
                    onClick={() => fetchReadings(selectedRange, true)}
                    disabled={loadingReadings}
                    aria-label="Refresh sensor readings"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                    <RefreshCw size={14} className={loadingReadings ? "animate-spin" : ""} />
                    <span>Refresh</span>
                </button> */}
            </div>

            {/* Header Card matching Device Detail View */}
            <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                        <h1 className="text-xl sm:text-2xl font-semibold text-[var(--foreground)] truncate">
                            {currentSensor?.name || `Sensor #${sensorId}`}
                        </h1>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-hint)] mt-1">
                            {effectiveStatus && (
                                <span
                                    className={`inline-flex items-center gap-1.5 font-medium ${
                                        effectiveStatus === "Online"
                                            ? "text-emerald-600 dark:text-[#00E5A3]"
                                            : "text-[var(--text-hint)]"
                                    }`}
                                >
                                    <span
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            effectiveStatus === "Online"
                                                ? "bg-emerald-500 dark:bg-[#00E5A3]"
                                                : "bg-gray-400"
                                        }`}
                                    />
                                    {effectiveStatus}
                                </span>
                            )}
                            <span className="font-mono">#{sensorId}</span>
                            {effectiveLastSeenAt && (
                                <span>Last seen {formatFullDisplayDate(effectiveLastSeenAt)}</span>
                            )}
                        </div>
                    </div>

                    {/* Right Badges & Live Reading */}
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                        {effectiveCurrentValue !== null && effectiveCurrentValue !== undefined && (
                            <div className="flex items-baseline gap-1.5 pr-1">
                                <span className="text-xs text-[var(--text-hint)]">Now</span>
                                <span className="text-xl sm:text-2xl font-bold tabular-nums text-[var(--foreground)]">
                                    {effectiveCurrentValue}
                                </span>
                                {displayUnit && (
                                    <span className="text-xs font-medium text-[var(--text-hint)]">
                                        {displayUnit}
                                    </span>
                                )}
                            </div>
                        )}
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]">
                            {displayName}
                        </span>
                        {displayUnit && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--color-badge-role-bg)] text-[var(--color-badge-role-text)] dark:bg-[var(--color-badge-role-bg-dark)] dark:text-[var(--color-badge-role-text-dark)]">
                                {displayUnit}
                            </span>
                        )}
                        {readingsData?.resolution && (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)] uppercase">
                                {readingsData.resolution}
                            </span>
                        )}
                    </div>
                </div>

                {/* 2-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                        <p className="text-xs text-[var(--text-hint)] font-medium">Placement</p>
                        <p className="text-sm font-semibold text-[var(--foreground)] mt-1 truncate">
                            {device ? `Device: ${device.name} (${device.deviceType})` : `Sensor #${sensorId}`}
                        </p>
                        <p className="text-xs text-[var(--text-hint)] mt-0.5 truncate">
                            {device?.assignment?.farmName ? `Farm: ${device.assignment.farmName}` : "Telemetry Sensor"}
                        </p>
                    </div>

                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-4">
                        <p className="text-xs text-[var(--text-hint)] font-medium">Latest Reading</p>
                        <p className="text-sm font-mono font-semibold text-[var(--foreground)] mt-1 truncate">
                            {latestPoint ? formatFullDisplayDate(latestPoint.time) : "No recent data"}
                        </p>
                        <p className="text-xs text-[var(--text-hint)] mt-0.5">
                            {validPoints.length > 0
                                ? `${validPoints.length} telemetry points in selected range`
                                : "Waiting for sensor readings"}
                        </p>
                    </div>
                </div>
            </div>

            {/* Time Range & Calendar Filter Bar */}
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="relative">
                            <select
                                aria-label="Time range"
                                value={selectedRange}
                                onChange={(e) => handleRangePreset(e.target.value as TimeRangeOption)}
                                className={`appearance-none h-10 pl-3.5 pr-9 rounded-lg border bg-[var(--surface)] text-sm font-medium text-[var(--foreground)] focus:outline-none cursor-pointer transition-colors ${
                                    selectedRange === "live"
                                        ? "border-emerald-500 dark:border-[#00E5A3] ring-1 ring-emerald-500/20 dark:ring-[#00E5A3]/20"
                                        : "border-[var(--input-border)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)]"
                                }`}
                            >
                                <option value="live">Live (last hour)</option>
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

                        {selectedRange === "live" && (
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border ${
                                    liveConnectionState === "connected"
                                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-[#00E5A3]"
                                        : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-hint)]"
                                }`}
                            >
                                <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        liveConnectionState === "connected"
                                            ? "bg-emerald-500 dark:bg-[#00E5A3] animate-pulse"
                                            : "bg-amber-500"
                                    }`}
                                />
                                {liveConnectionState === "connected"
                                    ? "Live"
                                    : liveConnectionState === "reconnecting"
                                        ? "Reconnecting…"
                                        : "Connecting…"}
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap items-end gap-2.5">
                        <div className="w-full sm:w-44">
                            <label
                                htmlFor="sensor-filter-from"
                                className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                            >
                                From
                            </label>
                            <input
                                id="sensor-filter-from"
                                type="date"
                                value={fromDate}
                                onChange={(e) => {
                                    setSelectedRange("custom");
                                    setFromDate(e.target.value);
                                }}
                                className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors tabular-nums"
                            />
                        </div>
                        <div className="w-full sm:w-44">
                            <label
                                htmlFor="sensor-filter-to"
                                className="block text-xs font-medium text-[var(--text-hint)] mb-1"
                            >
                                To
                            </label>
                            <input
                                id="sensor-filter-to"
                                type="date"
                                value={toDate}
                                onChange={(e) => {
                                    setSelectedRange("custom");
                                    setToDate(e.target.value);
                                }}
                                className="w-full h-10 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none transition-colors tabular-nums"
                            />
                        </div>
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

            {/* Error Message */}
            {error && (
                <div className="rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-4 text-center">
                    <AlertCircle size={20} className="mx-auto text-red-500 mb-1" />
                    <p className="text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
                    <button
                        type="button"
                        onClick={() => fetchReadings(selectedRange, true)}
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#004C4B] dark:text-[#00E5A3] hover:underline cursor-pointer"
                    >
                        <RefreshCw size={13} /> Retry loading readings
                    </button>
                </div>
            )}

            {/* Stat Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {/* Current / Latest Reading */}
                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 shadow-xs">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Current Reading</p>
                    <p className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                        {effectiveCurrentValue !== null && effectiveCurrentValue !== undefined
                            ? `${effectiveCurrentValue} ${displayUnit}`
                            : latestPoint?.avg !== null && latestPoint?.avg !== undefined
                                ? `${latestPoint.avg} ${displayUnit}`
                                : "—"}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                        {latestPoint ? `Recorded: ${formatDisplayTime(latestPoint.time)}` : "Live telemetry"}
                    </p>
                </div>

                {/* Average */}
                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 shadow-xs">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Average</p>
                    <p className="text-xl sm:text-2xl font-bold text-[#004C4B] dark:text-[#00E5A3] mt-1">
                        {avgVal !== null ? `${avgVal.toFixed(1)} ${displayUnit}` : "—"}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">
                        {selectedRange === "live"
                            ? "Over the last hour"
                            : selectedRange === "24h"
                                ? "Over selected 24 hours"
                                : selectedRange === "7d"
                                    ? "Over selected 7 days"
                                    : selectedRange === "30d"
                                        ? "Over selected 30 days"
                                        : "Over selected range"}
                    </p>
                </div>

                {/* Min */}
                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 shadow-xs">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Minimum</p>
                    <p className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                        {minVal !== null ? `${minVal} ${displayUnit}` : "—"}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">Lowest recorded point</p>
                </div>

                {/* Max */}
                <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-4 shadow-xs">
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Maximum</p>
                    <p className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                        {maxVal !== null ? `${maxVal} ${displayUnit}` : "—"}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">Highest recorded point</p>
                </div>
            </div>

            {/* Main Trend Graph Card */}
            <div className="rounded-xl bg-[var(--surface)] border border-[var(--card-border)] p-5 shadow-[var(--shadow-card)]">
                <div className="pb-4 mb-4 border-b border-[var(--border)]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-[var(--foreground)]">
                            Readings
                        </h2>
                        {readingsData?.resolution && (
                            <span className="text-[11px] font-medium uppercase px-2 py-0.5 rounded-md bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)]">
                                {readingsData.resolution}
                            </span>
                        )}
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--text-hint)] mt-1">
                        {selectedRange === "live"
                            ? "The last hour, updated as new readings arrive. Gaps mean no data."
                            : "The average of each period as a line, with the lowest and highest values as a band. Gaps mean no data."}
                    </p>
                </div>

                {/* Loading State */}
                {loadingReadings && (
                    <div className="py-6 space-y-4">
                        <div className="flex items-end gap-3 h-56">
                            <div className="flex flex-col justify-between h-full py-2">
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <Skeleton key={i} className="h-3 w-8" />
                                ))}
                            </div>
                            <Skeleton className="flex-1 h-full rounded-xl" />
                        </div>
                        <div className="flex items-center justify-between pl-11">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-3 w-12" />
                            ))}
                        </div>
                    </div>
                )}

                {/* Empty State */}
                {!loadingReadings && validPoints.length === 0 && (
                    <div className="py-24 text-center text-sm text-[var(--text-hint)]">
                        No readings recorded for this sensor in the selected time range.
                    </div>
                )}

                {/* Graph View */}
                {!loadingReadings && validPoints.length > 0 && (
                    <div className="space-y-4">
                        <div className="relative">
                            <div className="h-64 sm:h-72 w-full">
                                <svg
                                    ref={chartSvgRef}
                                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                                    onMouseMove={handleChartMouseMove}
                                    onMouseLeave={() => setHoveredCoord(null)}
                                    className="w-full h-full overflow-visible cursor-crosshair"
                                    preserveAspectRatio="none"
                                >
                                    {/* Horizontal Grid Lines & Y-Axis Labels */}
                                    {yTicks.map((tick, idx) => (
                                        <g key={idx}>
                                            <line
                                                x1={chartPadding.left}
                                                y1={tick.y}
                                                x2={chartWidth - chartPadding.right}
                                                y2={tick.y}
                                                stroke="currentColor"
                                                className="text-[var(--border)]"
                                                strokeWidth="1"
                                            />
                                            <text
                                                x={chartPadding.left - 8}
                                                y={tick.y + 4}
                                                textAnchor="end"
                                                className="fill-[var(--text-hint)] text-[11px] font-mono"
                                            >
                                                {tick.label}
                                            </text>
                                        </g>
                                    ))}

                                    {/* X-Axis Labels */}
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

                                    {/* Draw Segment Min-Max Bands & Average Lines */}
                                    {svgPaths.map((p, i) => (
                                        <g key={i}>
                                            {p.bandD && (
                                                <path
                                                    d={p.bandD}
                                                    className="fill-emerald-500/15 dark:fill-[#00E5A3]/15"
                                                />
                                            )}
                                            <path
                                                d={p.lineD}
                                                fill="none"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                className="stroke-emerald-500 dark:stroke-[#00E5A3]"
                                            />
                                        </g>
                                    ))}

                                    {/* Live Endpoint Dot & Badge */}
                                    {selectedRange === "live" && coordinates.length > 0 && (() => {
                                        const lastCoord = coordinates[coordinates.length - 1];
                                        const lastVal = lastCoord.point.avg ?? lastCoord.point.min ?? lastCoord.point.max;
                                        return (
                                            <g className="pointer-events-none">
                                                <circle
                                                    cx={lastCoord.x}
                                                    cy={lastCoord.y}
                                                    r="4.5"
                                                    className="fill-emerald-600 dark:fill-[#00E5A3] stroke-[var(--surface)] stroke-2"
                                                />
                                                {lastVal !== null && lastVal !== undefined && (
                                                    <g transform={`translate(${Math.min(chartWidth - 88, lastCoord.x + 8)}, ${Math.max(12, lastCoord.y - 10)})`}>
                                                        <rect
                                                            width="80"
                                                            height="20"
                                                            rx="5"
                                                            className="fill-[var(--color-primary)] dark:fill-[#00E5A3]"
                                                        />
                                                        <text
                                                            x="40"
                                                            y="13.5"
                                                            textAnchor="middle"
                                                            className="fill-white dark:fill-[#001A1A] text-[10px] font-semibold font-mono"
                                                        >
                                                            {`${lastVal}${displayUnit ? ` ${displayUnit}` : ""}`}
                                                        </text>
                                                    </g>
                                                )}
                                            </g>
                                        );
                                    })()}

                                    {/* Hover Crosshair & Active Dot */}
                                    {hoveredCoord && (
                                        <g className="pointer-events-none">
                                            <line
                                                x1={hoveredCoord.x}
                                                y1={chartPadding.top}
                                                x2={hoveredCoord.x}
                                                y2={chartHeight - chartPadding.bottom}
                                                stroke="currentColor"
                                                className="text-[var(--border)]"
                                                strokeWidth="1"
                                            />
                                            <circle
                                                cx={hoveredCoord.x}
                                                cy={hoveredCoord.y}
                                                r="4.5"
                                                className="fill-emerald-500 dark:fill-[#00E5A3] stroke-[var(--surface)] stroke-2"
                                            />
                                        </g>
                                    )}
                                </svg>
                            </div>

                            {/* Floating Tooltip Card on Hover */}
                            {hoveredCoord && (
                                <div
                                    style={{
                                        left: `${(hoveredCoord.x / chartWidth) * 100}%`,
                                        top: `${Math.max(8, Math.min(60, (hoveredCoord.y / chartHeight) * 100 - 12))}%`,
                                        transform:
                                            hoveredCoord.x > chartWidth * 0.65
                                                ? "translate(-105%, -50%)"
                                                : "translate(12px, -50%)",
                                    }}
                                    className="pointer-events-none absolute z-20 min-w-[190px] rounded-lg border border-[var(--card-border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-md text-xs"
                                >
                                    <p className="font-semibold text-[var(--foreground)] mb-1.5">
                                        {formatFullDisplayDate(hoveredCoord.point.time)}
                                    </p>
                                    <div className="space-y-1">
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-[var(--text-hint)]">Average</span>
                                            <span className="font-mono font-semibold text-[var(--foreground)]">
                                                {hoveredCoord.point.avg !== null ? `${hoveredCoord.point.avg} ${displayUnit}` : "—"}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-[var(--text-hint)]">Lowest</span>
                                            <span className="font-mono font-semibold text-[var(--foreground)]">
                                                {hoveredCoord.point.min !== null ? `${hoveredCoord.point.min} ${displayUnit}` : "—"}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <span className="text-[var(--text-hint)]">Highest</span>
                                            <span className="font-mono font-semibold text-[var(--foreground)]">
                                                {hoveredCoord.point.max !== null ? `${hoveredCoord.point.max} ${displayUnit}` : "—"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Summary Footer (Lowest / Average / Highest) */}
                        {/* <div className="grid grid-cols-3 gap-4 pt-3 border-t border-[var(--border)]">
                            <div>
                                <p className="text-xs text-[var(--text-hint)]">Lowest</p>
                                <p className="text-sm sm:text-base font-mono font-semibold text-[var(--foreground)] mt-0.5">
                                    {minVal !== null ? `${minVal} ${displayUnit}` : "—"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-[var(--text-hint)]">Average</p>
                                <p className="text-sm sm:text-base font-mono font-semibold text-[var(--foreground)] mt-0.5">
                                    {avgVal !== null ? `${Number(avgVal.toFixed(2))} ${displayUnit}` : "—"}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-[var(--text-hint)]">Highest</p>
                                <p className="text-sm sm:text-base font-mono font-semibold text-[var(--foreground)] mt-0.5">
                                    {maxVal !== null ? `${maxVal} ${displayUnit}` : "—"}
                                </p>
                            </div>
                        </div> */}
                    </div>
                )}
            </div>

        </div>
    );
}
