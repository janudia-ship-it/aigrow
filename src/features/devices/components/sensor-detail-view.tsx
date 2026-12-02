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
    Cpu,
    MapPin,
    BarChart2,
    Sliders,
    Layers,
} from "lucide-react";
import type { Sensor, SensorType, SensorReadings, SensorReadingPoint, DeviceDetails } from "../types/device";
import { getSensorReadings, getDeviceById, getSensorTypes } from "../services/device-service";

interface SensorDetailViewProps {
    sensorId: number;
    deviceId?: number;
}

type TimeRangeOption = "24h" | "7d" | "30d";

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
    const [selectedRange, setSelectedRange] = useState<TimeRangeOption>("24h");
    const [readingsData, setReadingsData] = useState<SensorReadings | null>(null);
    const [loadingReadings, setLoadingReadings] = useState(false);
    const [loadingDevice, setLoadingDevice] = useState(!!deviceId);
    const [error, setError] = useState<string | null>(null);
    const [hoveredPoint, setHoveredPoint] = useState<SensorReadingPoint | null>(null);

    const cacheRef = useRef<Record<string, SensorReadings>>({});

    // Load device and sensor types metadata
    useEffect(() => {
        let isMounted = true;

        getSensorTypes()
            .then((types) => {
                if (isMounted) setSensorTypes(types);
            })
            .catch(() => {});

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

    // Fetch sensor readings
    const fetchReadings = useCallback(
        async (range: TimeRangeOption, force: boolean = false) => {
            const cacheKey = `${sensorId}-${range}`;
            if (!force && cacheRef.current[cacheKey]) {
                setReadingsData(cacheRef.current[cacheKey]);
                setLoadingReadings(false);
                setError(null);
                return;
            }

            setLoadingReadings(true);
            setError(null);

            try {
                const now = new Date();
                let fromDate: Date;
                if (range === "24h") {
                    fromDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                } else if (range === "7d") {
                    fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                } else {
                    fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                }

                const from = formatFarmLocalTime(fromDate);
                const to = formatFarmLocalTime(now);

                const data = await getSensorReadings(sensorId, from, to);
                cacheRef.current[cacheKey] = data;
                setReadingsData(data);
            } catch (err: any) {
                setError(err.message || "Failed to load sensor readings.");
            } finally {
                setLoadingReadings(false);
            }
        },
        [sensorId]
    );

    useEffect(() => {
        fetchReadings(selectedRange);
    }, [selectedRange, fetchReadings]);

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

    // Build SVG paths for the main chart
    const { svgPaths, chartWidth, chartHeight, coordinates } = useMemo(() => {
        const width = 800;
        const height = 260;
        const padding = { top: 20, bottom: 30, left: 20, right: 20 };
        const innerWidth = width - padding.left - padding.right;
        const innerHeight = height - padding.top - padding.bottom;

        const points = readingsData?.points || [];
        if (points.length < 2 || minVal === null || maxVal === null) {
            return { svgPaths: [], chartWidth: width, chartHeight: height, coordinates: [] };
        }

        const effectiveMin = minVal === maxVal ? minVal - 1 : minVal;
        const effectiveMax = minVal === maxVal ? maxVal + 1 : maxVal;
        const range = effectiveMax - effectiveMin;

        const segments: { x: number; y: number; point: SensorReadingPoint }[][] = [];
        let currentSegment: { x: number; y: number; point: SensorReadingPoint }[] = [];
        const allCoords: { x: number; y: number; point: SensorReadingPoint }[] = [];

        points.forEach((p, idx) => {
            const isNull = p.avg === null && p.min === null && p.max === null;
            if (isNull) {
                if (currentSegment.length > 0) {
                    segments.push(currentSegment);
                    currentSegment = [];
                }
            } else {
                const val = p.avg ?? p.min ?? p.max ?? effectiveMin;
                const x = padding.left + (idx / (points.length - 1)) * innerWidth;
                const y = padding.top + innerHeight - ((val - effectiveMin) / range) * innerHeight;
                const coord = { x, y, point: p };
                currentSegment.push(coord);
                allCoords.push(coord);
            }
        });

        if (currentSegment.length > 0) {
            segments.push(currentSegment);
        }

        const paths = segments.map((seg) => {
            if (seg.length === 1) {
                return {
                    lineD: `M ${seg[0].x} ${seg[0].y} m -3, 0 a 3,3 0 1,0 6,0 a 3,3 0 1,0 -6,0`,
                    areaD: "",
                };
            }
            const lineD = seg.reduce(
                (acc, pt, i) => `${acc} ${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`,
                ""
            );
            const firstPt = seg[0];
            const lastPt = seg[seg.length - 1];
            const bottomY = padding.top + innerHeight;
            const areaD = `${lineD} L ${lastPt.x.toFixed(1)} ${bottomY} L ${firstPt.x.toFixed(1)} ${bottomY} Z`;

            return { lineD, areaD };
        });

        return { svgPaths: paths, chartWidth: width, chartHeight: height, coordinates: allCoords };
    }, [readingsData, minVal, maxVal]);

    const pathname = usePathname();
    const devicesBase = pathname?.startsWith("/all-devices") ? "/all-devices" : "/devices";
    const backUrl = deviceId ? `${devicesBase}/${deviceId}` : devicesBase;

    return (
        <div className="space-y-6 pb-10">
            {/* Top Bar: Back + Breadcrumb + Refresh Pill */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 dark:text-gray-400 min-w-0">
                    <button
                        type="button"
                        onClick={() => router.push(backUrl)}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#004C4B] dark:text-[#00E5A3] hover:opacity-80 transition cursor-pointer shrink-0"
                    >
                        <ArrowLeft size={15} />
                        <span>Back</span>
                    </button>
                    {device?.assignment?.farmName && (
                        <>
                            <span className="text-gray-300 dark:text-gray-700">/</span>
                            <span className="truncate max-w-[140px]">
                                Farm: <span className="text-[#004C4B] dark:text-[#00E5A3] font-medium">{device.assignment.farmName}</span>
                            </span>
                        </>
                    )}
                    {device && (
                        <>
                            <span className="text-gray-300 dark:text-gray-700">/</span>
                            <Link
                                href={`${devicesBase}/${device.id}`}
                                className="hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition truncate max-w-[140px]"
                            >
                                {device.name}
                            </Link>
                        </>
                    )}
                    <span className="text-gray-300 dark:text-gray-700">/</span>
                    <span className="font-semibold text-gray-800 dark:text-gray-200 truncate">
                        {currentSensor?.name || `Sensor #${sensorId}`}
                    </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {/* Time Range Pill Selector */}
                    <div className="inline-flex rounded-full bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-0.5 text-xs">
                        {(["24h", "7d", "30d"] as TimeRangeOption[]).map((range) => (
                            <button
                                key={range}
                                type="button"
                                onClick={() => setSelectedRange(range)}
                                className={`px-3 py-1 rounded-full font-medium transition cursor-pointer ${
                                    selectedRange === range
                                        ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] font-semibold"
                                        : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                                }`}
                            >
                                {range === "24h" ? "24h" : range === "7d" ? "7d" : "30d"}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={() => fetchReadings(selectedRange, true)}
                        disabled={loadingReadings}
                        aria-label="Refresh readings"
                        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0D0D0D] px-4 py-1.5 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer disabled:opacity-50 shadow-2xs"
                    >
                        <RefreshCw size={13} className={loadingReadings ? "animate-spin" : ""} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* Header Card matching Device Detail View */}
            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-5 sm:p-6 shadow-xs space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex items-center justify-center w-11 h-11 rounded-xl text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Activity size={26} />
                        </div>

                        <div className="min-w-0">
                            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100 truncate">
                                {currentSensor?.name || `Sensor #${sensorId}`}
                            </h1>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Sensor ID: #{sensorId}
                            </p>
                        </div>
                    </div>

                    {/* Right Pill Badges */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]">
                            {displayName}
                        </span>
                        {displayUnit && (
                            <span className="inline-flex items-center px-3.5 py-1 rounded-full text-xs font-semibold bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3]">
                                {displayUnit}
                            </span>
                        )}
                        {readingsData?.resolution && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 uppercase">
                                {readingsData.resolution}
                            </span>
                        )}
                    </div>
                </div>

                {/* 2-Column Info Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="rounded-xl bg-[#EEF4F1]/60 dark:bg-[#142623]/60 p-4 flex items-start gap-3">
                        <MapPin size={16} className="text-[#004C4B] dark:text-[#00E5A3] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Placement</p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5 truncate">
                                {device ? `Device: ${device.name} (${device.deviceType})` : `Sensor #${sensorId}`}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5 truncate">
                                {device?.assignment?.farmName ? `Farm: ${device.assignment.farmName}` : "Telemetry Sensor"}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl bg-[#EEF4F1]/60 dark:bg-[#142623]/60 p-4 flex items-start gap-3">
                        <Clock size={16} className="text-[#004C4B] dark:text-[#00E5A3] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">Latest Reading</p>
                            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5 truncate">
                                {latestPoint ? formatFullDisplayDate(latestPoint.time) : "No recent data"}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                                {validPoints.length > 0
                                    ? `${validPoints.length} telemetry points in last ${selectedRange}`
                                    : "Waiting for sensor readings"}
                            </p>
                        </div>
                    </div>
                </div>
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
                        {currentSensor?.value !== null && currentSensor?.value !== undefined
                            ? `${currentSensor.value} ${displayUnit}`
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
                        Over selected {selectedRange === "24h" ? "24 hours" : selectedRange === "7d" ? "7 days" : "30 days"}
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
            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-5 sm:p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                        <TrendingUp size={18} className="text-[#004C4B] dark:text-[#00E5A3]" />
                        <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                            Telemetry Trend Analysis
                        </h2>
                        {readingsData?.resolution && (
                            <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3]">
                                {readingsData.resolution} Resolution
                            </span>
                        )}
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-2">
                        {hoveredPoint ? (
                            <span className="font-semibold text-gray-900 dark:text-gray-100 px-2 py-1 rounded-lg bg-gray-100 dark:bg-[#1C1C1E]">
                                {hoveredPoint.avg !== null ? `${hoveredPoint.avg} ${displayUnit}` : "Gap"} • {formatFullDisplayDate(hoveredPoint.time)}
                            </span>
                        ) : (
                            <span>
                                {readingsData ? `${readingsData.points.length} points plotted` : "Loading..."}
                            </span>
                        )}
                    </div>
                </div>

                {/* Loading State */}
                {loadingReadings && (
                    <div className="py-24 flex flex-col items-center justify-center space-y-3">
                        <RefreshCw size={28} className="text-[#004C4B] dark:text-[#00E5A3] animate-spin" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">Loading sensor telemetry...</p>
                    </div>
                )}

                {/* Graph View */}
                {!loadingReadings && validPoints.length === 0 && (
                    <div className="py-24 text-center text-sm text-gray-400 dark:text-gray-500">
                        No readings recorded for this sensor in the selected time range.
                    </div>
                )}

                {!loadingReadings && validPoints.length > 0 && (
                    <div className="relative">
                        <div className="h-64 sm:h-72 w-full">
                            <svg
                                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                                className="w-full h-full overflow-visible"
                                preserveAspectRatio="none"
                            >
                                <defs>
                                    <linearGradient id={`detail-gradient-${sensorId}`} x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#00E5A3" stopOpacity="0.4" />
                                        <stop offset="100%" stopColor="#00E5A3" stopOpacity="0.0" />
                                    </linearGradient>
                                </defs>

                                {/* Background Grid Lines */}
                                <line x1="20" y1="20" x2="780" y2="20" stroke="currentColor" className="text-gray-100 dark:text-gray-800/60" strokeDasharray="4 4" />
                                <line x1="20" y1="125" x2="780" y2="125" stroke="currentColor" className="text-gray-100 dark:text-gray-800/60" strokeDasharray="4 4" />
                                <line x1="20" y1="230" x2="780" y2="230" stroke="currentColor" className="text-gray-100 dark:text-gray-800/60" strokeDasharray="4 4" />

                                {/* Draw Segment Paths */}
                                {svgPaths.map((p, i) => (
                                    <g key={i}>
                                        {p.areaD && (
                                            <path
                                                d={p.areaD}
                                                fill={`url(#detail-gradient-${sensorId})`}
                                            />
                                        )}
                                        <path
                                            d={p.lineD}
                                            fill="none"
                                            stroke="#00A876"
                                            strokeWidth="2.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            className="dark:stroke-[#00E5A3]"
                                        />
                                    </g>
                                ))}

                                {/* Interactive Hover Point Markers */}
                                {coordinates.map((coord, idx) => (
                                    <circle
                                        key={idx}
                                        cx={coord.x}
                                        cy={coord.y}
                                        r={hoveredPoint?.time === coord.point.time ? 5 : 2}
                                        className={`transition-all ${
                                            hoveredPoint?.time === coord.point.time
                                                ? "fill-[#004C4B] dark:fill-[#00E5A3] stroke-white dark:stroke-[#0D0D0D] stroke-2"
                                                : "fill-transparent hover:fill-[#00A876]"
                                        }`}
                                        onMouseEnter={() => setHoveredPoint(coord.point)}
                                    />
                                ))}
                            </svg>
                        </div>

                        {/* X-Axis Labels */}
                        <div className="flex items-center justify-between text-xs text-gray-400 mt-2 px-2 border-t border-gray-100 dark:border-gray-800 pt-2">
                            <span>
                                {readingsData?.points[0]?.time
                                    ? formatFullDisplayDate(readingsData.points[0].time)
                                    : "Start"}
                            </span>
                            <span>
                                {readingsData?.points[Math.floor(readingsData.points.length / 2)]?.time
                                    ? formatFullDisplayDate(readingsData.points[Math.floor(readingsData.points.length / 2)].time)
                                    : "Mid"}
                            </span>
                            <span>
                                {readingsData?.points[readingsData.points.length - 1]?.time
                                    ? formatFullDisplayDate(readingsData.points[readingsData.points.length - 1].time)
                                    : "Latest"}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* Readings History Table Card */}
            <div className="rounded-2xl bg-white dark:bg-[#0D0D0D] border border-gray-200 dark:border-gray-800 p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                        <Clock size={18} className="text-[#004C4B] dark:text-[#00E5A3]" />
                        <h2 className="text-base font-bold text-gray-900 dark:text-gray-100">
                            Recorded Telemetry Log
                        </h2>
                    </div>
                    <span className="text-xs text-gray-400">
                        {validPoints.length} valid entries
                    </span>
                </div>

                {validPoints.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-800 bg-white/70 dark:bg-[#0D0D0D] py-12 text-center space-y-2">
                        <Clock size={28} className="mx-auto text-gray-400" />
                        <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                            No telemetry logs available for this period.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {/* Table Header Pill */}
                        <div className="hidden md:grid md:grid-cols-12 items-center rounded-full bg-[#DCE7E1] dark:bg-[#142623] border border-[#004C4B]/30 dark:border-[#00E5A3]/30 px-6 py-3 text-xs sm:text-sm font-semibold text-[#004C4B] dark:text-[#00E5A3]">
                            <div className="col-span-1 text-center">#</div>
                            <div className="col-span-4 text-center">Timestamp</div>
                            <div className="col-span-3 text-center">Average Value</div>
                            <div className="col-span-2 text-center">Min / Max</div>
                            <div className="col-span-2 text-center">Unit</div>
                        </div>

                        {/* Pill Rows */}
                        <div className="space-y-2.5">
                            {validPoints
                                .slice(-30)
                                .reverse()
                                .map((pt, i) => (
                                    <div
                                        key={i}
                                        className="grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-0 rounded-2xl md:rounded-full bg-white dark:bg-[#121214] border border-gray-100 dark:border-gray-800 px-5 md:px-6 py-3.5 shadow-2xs hover:border-[#004C4B]/50 dark:hover:border-[#00E5A3]/50 hover:shadow-sm transition text-sm"
                                    >
                                        {/* # */}
                                        <div className="md:col-span-1 flex md:justify-center items-center justify-between">
                                            <span className="md:hidden text-xs font-semibold text-gray-400">#</span>
                                            <span className="text-gray-700 dark:text-gray-300 font-medium">
                                                {i + 1}
                                            </span>
                                        </div>

                                        {/* Timestamp */}
                                        <div className="md:col-span-4 flex md:justify-center items-center justify-between">
                                            <span className="md:hidden text-xs font-semibold text-gray-400">Timestamp</span>
                                            <span className="text-gray-600 dark:text-gray-300 font-medium text-xs sm:text-sm">
                                                {formatFullDisplayDate(pt.time)}
                                            </span>
                                        </div>

                                        {/* Average Value */}
                                        <div className="md:col-span-3 flex md:justify-center items-center justify-between">
                                            <span className="md:hidden text-xs font-semibold text-gray-400">Average</span>
                                            <span className="font-bold text-gray-900 dark:text-gray-100">
                                                {pt.avg !== null ? pt.avg : "—"}
                                            </span>
                                        </div>

                                        {/* Min / Max */}
                                        <div className="md:col-span-2 flex md:justify-center items-center justify-between">
                                            <span className="md:hidden text-xs font-semibold text-gray-400">Min / Max</span>
                                            <span className="text-gray-500 dark:text-gray-400 font-mono text-xs">
                                                {pt.min !== null && pt.max !== null
                                                    ? `${pt.min} – ${pt.max}`
                                                    : pt.min !== null
                                                    ? `${pt.min}`
                                                    : pt.max !== null
                                                    ? `${pt.max}`
                                                    : "—"}
                                            </span>
                                        </div>

                                        {/* Unit */}
                                        <div className="md:col-span-2 flex md:justify-center items-center justify-between">
                                            <span className="md:hidden text-xs font-semibold text-gray-400">Unit</span>
                                            <span className="text-gray-400 font-medium text-xs">
                                                {displayUnit || "—"}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
