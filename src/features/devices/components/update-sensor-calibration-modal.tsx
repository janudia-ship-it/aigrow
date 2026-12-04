"use client";

import { useState, useEffect } from "react";
import { X, Sliders, AlertCircle, Loader2, RotateCcw } from "lucide-react";
import type { Sensor } from "../types/device";
import { updateSensorCalibration } from "../services/device-service";

interface UpdateSensorCalibrationModalProps {
    sensor: Sensor | null;
    isOpen: boolean;
    onClose: () => void;
    onCalibrationUpdated: (sensorId: number, slots: (number | null)[]) => void;
}

const SLOT_COUNT = 9;
const MIN_VAL = -999999.9999;
const MAX_VAL = 999999.9999;
const DECIMAL_REGEX = /^-?\d{1,6}(\.\d{1,4})?$/;

export default function UpdateSensorCalibrationModal({
    sensor,
    isOpen,
    onClose,
    onCalibrationUpdated,
}: UpdateSensorCalibrationModalProps) {
    const [slotInputs, setSlotInputs] = useState<string[]>(Array(SLOT_COUNT).fill(""));
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen && sensor) {
            const existingSlots =
                sensor.calibrationSlots ??
                (Array.isArray(sensor.calibration)
                    ? sensor.calibration
                    : sensor.calibration?.slots) ??
                null;
            if (Array.isArray(existingSlots) && existingSlots.length > 0) {
                setSlotInputs(
                    Array.from({ length: SLOT_COUNT }, (_, idx) => {
                        const val = existingSlots[idx];
                        return val !== null && val !== undefined ? String(val) : "";
                    })
                );
            } else {
                setSlotInputs(Array(SLOT_COUNT).fill(""));
            }
            setError(null);
        }
    }, [isOpen, sensor]);

    if (!isOpen || !sensor) return null;

    const handleSlotChange = (index: number, value: string) => {
        setSlotInputs((prev) => {
            const next = [...prev];
            next[index] = value;
            return next;
        });
    };

    const handleClearAll = () => {
        setSlotInputs(Array(SLOT_COUNT).fill(""));
        setError(null);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const parsedSlots: (number | null)[] = [];
        for (let i = 0; i < SLOT_COUNT; i++) {
            const raw = slotInputs[i].trim();
            if (raw === "") {
                parsedSlots.push(null);
                continue;
            }
            if (!DECIMAL_REGEX.test(raw)) {
                setError(
                    `Slot ${i + 1} must be a valid number (-999,999.9999 to 999,999.9999) with at most 4 decimal places.`
                );
                return;
            }
            const num = Number(raw);
            if (!Number.isFinite(num) || num < MIN_VAL || num > MAX_VAL) {
                setError(
                    `Slot ${i + 1} must be between -999,999.9999 and 999,999.9999.`
                );
                return;
            }
            parsedSlots.push(num);
        }

        setSubmitting(true);
        try {
            await updateSensorCalibration(sensor.id, { slots: parsedSlots });
            onCalibrationUpdated(sensor.id, parsedSlots);
            onClose();
        } catch (err: unknown) {
            setError(
                err instanceof Error ? err.message : "Failed to update sensor calibration"
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="update-calibration-title"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal Dialog */}
            <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all max-h-[90dvh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Sliders size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="update-calibration-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Update sensor calibration
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {sensor.name} ({sensor.sensorType})
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        aria-label="Close"
                        className="rounded-full p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer shrink-0"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    {/* Error Banner */}
                    {error && (
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-3 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
                            <AlertCircle size={15} className="shrink-0 mt-0.5" />
                            <span className="flex-1">{error}</span>
                        </div>
                    )}

                    {/* Info Notice */}
                    <div className="rounded-xl bg-[#EEF4F1]/70 dark:bg-[#142623]/70 p-3 text-xs text-gray-600 dark:text-gray-300 flex items-start gap-2">
                        <AlertCircle size={15} className="text-[#004C4B] dark:text-[#00E5A3] shrink-0 mt-0.5" />
                        <span>
                            Enter up to 9 firmware calibration slots (blank = unused/null). Overwrites previous calibration; leaving all blank resets to raw readings on next boot.
                        </span>
                    </div>

                    {/* Clear All Row */}
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                            Calibration slots (Slot 1 – Slot 9)
                        </span>
                        <button
                            type="button"
                            onClick={handleClearAll}
                            disabled={submitting}
                            className="inline-flex items-center gap-1 rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer disabled:opacity-50"
                        >
                            <RotateCcw size={11} />
                            <span>Clear all (null)</span>
                        </button>
                    </div>

                    {/* 9 Calibration Slot Inputs */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {slotInputs.map((val, idx) => (
                            <div key={idx}>
                                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-400 mb-1">
                                    Slot {idx + 1}
                                </label>
                                <input
                                    type="number"
                                    step="0.0001"
                                    min={MIN_VAL}
                                    max={MAX_VAL}
                                    value={val}
                                    onChange={(e) => handleSlotChange(idx, e.target.value)}
                                    disabled={submitting}
                                    placeholder="null"
                                    className="w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-3.5 py-2 text-xs sm:text-sm font-mono text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition disabled:opacity-50"
                                />
                            </div>
                        ))}
                    </div>

                    <p className="text-[11px] text-gray-400">
                        Range: -999,999.9999 to 999,999.9999 (max 4 decimal places).
                    </p>

                    {/* Actions */}
                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-5 py-2.5 sm:py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-6 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-50 transition cursor-pointer shadow-xs"
                        >
                            {submitting && <Loader2 size={13} className="animate-spin" />}
                            <span>{submitting ? "Saving..." : "Save calibration"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
