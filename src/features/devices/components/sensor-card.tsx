"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Pencil,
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
    const basePrefix = pathname?.startsWith("/all-devices")
        ? "/all-devices"
        : "/devices";
    const sensorHref = deviceId
        ? `${basePrefix}/${deviceId}/sensors/${sensor.id}`
        : `/sensors/${sensor.id}`;

    const actionControl = isAdmin ? (
        <div className="relative" ref={menuRef}>
            <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={`Options for ${sensor.name}`}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
            >
                <MoreVertical size={15} />
            </button>

            {menuOpen && (
                <div
                    role="menu"
                    className="absolute right-0 top-full mt-1 w-52 rounded-xl bg-[var(--surface)] border border-[var(--card-border)] shadow-lg py-1.5 z-30"
                >
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setMenuOpen(false);
                            if (onUpdateSensor) {
                                onUpdateSensor(sensor);
                            } else {
                                onRename(sensor);
                            }
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors text-left cursor-pointer"
                    >
                        <Pencil size={12} />
                        <span>Update Sensor</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setMenuOpen(false);
                            onUpdateArea?.(sensor);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors text-left cursor-pointer"
                    >
                        <MapPin size={12} />
                        <span>Update Sensor Area</span>
                    </button>
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setMenuOpen(false);
                            onUpdateCalibration?.(sensor);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors text-left cursor-pointer"
                    >
                        <Sliders size={12} />
                        <span>Update Sensor Calibration</span>
                    </button>
                    <div className="my-1 border-t border-[var(--border)]" />
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setMenuOpen(false);
                            onDelete?.(sensor);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left cursor-pointer"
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
            onClick={() => onRename(sensor)}
            aria-label={`Rename ${sensor.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-heading)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
        >
            <Pencil size={13} />
        </button>
    ) : null;

    const readingText =
        sensor.value !== null && sensor.value !== undefined
            ? `${sensor.value} ${displayUnit}`
            : "—";

    return (
        <article className="group relative flex flex-col justify-between rounded-xl border border-[var(--card-border)] bg-[var(--surface-muted)] p-4 transition-colors hover:border-[var(--color-primary)] dark:hover:border-[var(--color-accent-mint)]">
            {/* Header: Name + Actions */}
            <div className="flex items-start justify-between gap-2">
                <Link
                    href={sensorHref}
                    className="min-w-0 flex-1 inline-flex items-center gap-1 text-sm font-semibold text-[var(--foreground)] hover:text-[var(--text-heading)] focus-visible:outline-none focus-visible:underline"
                >
                    <h3 className="truncate">{sensor.name}</h3>
                    <ChevronRight
                        size={14}
                        className="shrink-0 text-[var(--text-hint)] group-hover:text-[var(--text-heading)]"
                        aria-hidden="true"
                    />
                </Link>
                <div className="shrink-0 -mt-1 -mr-1">
                    {actionControl}
                </div>
            </div>

            {/* Primary Focal Point: Live Reading */}
            <Link
                href={sensorHref}
                className="my-3 block focus-visible:outline-none focus-visible:underline"
            >
                <p className="text-2xl font-mono font-semibold tracking-tight text-[var(--foreground)] group-hover:text-[var(--text-heading)] transition-colors tabular-nums">
                    {readingText}
                </p>
            </Link>

            {/* Footer Metadata: Type + Calibration */}
            <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs text-[var(--text-hint)] truncate">
                    {displayName}
                </span>
                {isAdmin && (
                    <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium uppercase tracking-wide ${hasCalibration
                                ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                : "bg-[var(--surface)] border border-[var(--border)] text-[var(--text-hint)]"
                            }`}
                    >
                        Cal: {hasCalibration ? "On" : "Off"}
                    </span>
                )}
            </div>
        </article>
    );
}
