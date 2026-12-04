"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
    Pencil,
    BarChart2,
    MoreVertical,
    MapPin,
    Sliders,
    Trash2,
    ChevronRight,
} from "lucide-react";
import type { Sensor, SensorType } from "../types/device";

interface SensorCardProps {
    sensor: Sensor;
    sensorTypeInfo?: SensorType | null;
    canManage: boolean;
    isAdmin?: boolean;
    deviceId?: number;
    calibrationOn?: boolean;
    onRename: (sensor: Sensor) => void;
    onUpdateSensor?: (sensor: Sensor) => void;
    onUpdateArea?: (sensor: Sensor) => void;
    onUpdateCalibration?: (sensor: Sensor) => void;
    onDelete?: (sensor: Sensor) => void;
}

export default function SensorCard({
    sensor,
    sensorTypeInfo,
    canManage,
    isAdmin = false,
    deviceId,
    calibrationOn,
    onRename,
    onUpdateSensor,
    onUpdateArea,
    onUpdateCalibration,
    onDelete,
}: SensorCardProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [menuOpen, setMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    const displayName = sensorTypeInfo?.displayName || sensor.sensorType;
    const displayUnit = sensor.unit || sensorTypeInfo?.unit || "";

    const rawSlots =
        sensor.calibrationSlots ??
        (Array.isArray(sensor.calibration)
            ? sensor.calibration
            : sensor.calibration?.slots) ??
        null;
    const hasCalibration =
        calibrationOn !== undefined
            ? calibrationOn
            : Array.isArray(rawSlots)
                ? rawSlots.some((v) => v !== null && v !== undefined)
                : Boolean(sensor.isCalibrated);

    // Close menu on click outside or Escape
    useEffect(() => {
        if (!menuOpen) return;
        function handleOutsideClick(e: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuOpen(false);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setMenuOpen(false);
            }
        }

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [menuOpen]);

    // Navigate to dedicated sensor details/readings page (preserving All Devices sidebar context)
    const handleCardClick = () => {
        const basePrefix = pathname?.startsWith("/all-devices")
            ? "/all-devices"
            : "/devices";
        if (deviceId) {
            router.push(`${basePrefix}/${deviceId}/sensors/${sensor.id}`);
        } else {
            router.push(`/sensors/${sensor.id}`);
        }
    };

    return (
        <div
            onClick={handleCardClick}
            className="group relative rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/60 dark:bg-[#142623]/60 p-4 transition duration-200 hover:border-[#004C4B]/70 dark:hover:border-[#00E5A3]/70 hover:shadow-md cursor-pointer"
        >
            {/* Header: Name + Actions */}
            <div>
                <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate group-hover:text-[#004C4B] dark:group-hover:text-[#00E5A3] transition">
                        {sensor.name}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                        {/* Move to details indicator */}
                        <span
                            title="Click to view sensor telemetry and history"
                            className="text-gray-400 group-hover:text-[#004C4B] dark:group-hover:text-[#00E5A3] transition flex items-center gap-1 p-1"
                        >
                            <BarChart2 size={14} />
                            <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                        </span>

                        {isAdmin ? (
                            <div className="relative" ref={menuRef}>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setMenuOpen((prev) => !prev);
                                    }}
                                    aria-label="Sensor options"
                                    className="p-1 rounded-full text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800 cursor-pointer transition"
                                >
                                    <MoreVertical size={14} />
                                </button>

                                {menuOpen && (
                                    <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 top-full mt-1 w-52 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                if (onUpdateSensor) {
                                                    onUpdateSensor(sensor);
                                                } else {
                                                    onRename(sensor);
                                                }
                                            }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                        >
                                            <Pencil size={12} />
                                            <span>Update Sensor</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onUpdateArea?.(sensor);
                                            }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                        >
                                            <MapPin size={12} />
                                            <span>Update Sensor Area</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onUpdateCalibration?.(sensor);
                                            }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                        >
                                            <Sliders size={12} />
                                            <span>Update Sensor Calibration</span>
                                        </button>
                                        <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onDelete?.(sensor);
                                            }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                        >
                                            <Trash2 size={12} />
                                            <span>Delete Sensor</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : canManage ? (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onRename(sensor);
                                }}
                                aria-label="Rename sensor"
                                className="text-[11px] font-medium text-[#004C4B] dark:text-[#00E5A3] hover:underline p-1 cursor-pointer rounded hover:bg-gray-200/50 dark:hover:bg-gray-800"
                            >
                                <Pencil size={11} />
                            </button>
                        ) : null}
                    </div>
                </div>

                {/* Sensor Type & Calibration Status */}
                <div className="mt-1 flex items-center justify-between gap-2 flex-wrap">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                        Sensor Type:{" "}
                        <span className="font-medium text-gray-700 dark:text-gray-300">
                            {displayName}
                        </span>
                        {displayUnit && (
                            <span className="ml-1 text-gray-400 font-normal">
                                ({displayUnit})
                            </span>
                        )}
                    </p>
                    {isAdmin && (
                        <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${hasCalibration
                                    ? "bg-[#D7E8DF] text-[#1E5440] dark:bg-[#1C3A32] dark:text-[#6EE7B7]"
                                    : "bg-gray-200/80 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                                }`}
                        >
                            <Sliders size={10} />
                            <span>Calibration: {hasCalibration ? "On" : "Off"}</span>
                        </span>
                    )}
                </div>
            </div>

            {/* Current Reading */}
            <div className="mt-3 pt-3 border-t border-gray-200/80 dark:border-gray-800/80 flex items-baseline justify-between">
                <span className="text-xs text-gray-500 dark:text-gray-400">Current Reading</span>
                <span className="text-lg font-bold text-gray-900 dark:text-gray-100 group-hover:text-[#004C4B] dark:group-hover:text-[#00E5A3] transition">
                    {sensor.value !== null && sensor.value !== undefined
                        ? `${sensor.value} ${displayUnit}`
                        : "—"}
                </span>
            </div>
        </div>
    );
}
