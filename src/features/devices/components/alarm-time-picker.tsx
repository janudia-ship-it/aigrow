"use client";

import { useState } from "react";
import { ChevronUp, ChevronDown, Clock, Plus, X } from "lucide-react";

interface AlarmTimePickerProps {
    selectedHours: number[];
    selectedMinute: number;
    onChangeHours: (hours: number[]) => void;
    onChangeMinute: (minute: number) => void;
}

function to12Hour(hour24: number): { hour12: number; period: "AM" | "PM" } {
    const period: "AM" | "PM" = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return { hour12, period };
}

function to24Hour(hour12: number, period: "AM" | "PM"): number {
    if (period === "AM") {
        return hour12 === 12 ? 0 : hour12;
    }
    return hour12 === 12 ? 12 : hour12 + 12;
}

function format12HourLabel(hour24: number, minute: number): string {
    const { hour12, period } = to12Hour(hour24);
    return `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;
}

export default function AlarmTimePicker({
    selectedHours,
    selectedMinute,
    onChangeHours,
    onChangeMinute,
}: AlarmTimePickerProps) {
    const safeHours = selectedHours.length > 0 ? selectedHours : [8];
    const [activeIndex, setActiveIndex] = useState<number>(0);

    const clampedIndex = Math.min(activeIndex, safeHours.length - 1);
    const activeHour24 = safeHours[clampedIndex] ?? 8;
    const { hour12, period } = to12Hour(activeHour24);

    const updateActiveHour24 = (nextHour24: number) => {
        const normalized = ((nextHour24 % 24) + 24) % 24;
        const updated = [...safeHours];
        updated[clampedIndex] = normalized;
        // Deduplicate & sort while keeping track of the edited value
        const uniqueSorted = Array.from(new Set(updated)).sort((a, b) => a - b);
        onChangeHours(uniqueSorted);
        const newIdx = uniqueSorted.indexOf(normalized);
        if (newIdx !== -1) setActiveIndex(newIdx);
    };

    const stepHour12 = (delta: number) => {
        const next12 = ((hour12 - 1 + delta + 12) % 12) + 1;
        updateActiveHour24(to24Hour(next12, period));
    };

    const togglePeriod = (nextPeriod: "AM" | "PM") => {
        if (nextPeriod === period) return;
        updateActiveHour24(to24Hour(hour12, nextPeriod));
    };

    const stepMinute = (delta: number) => {
        const nextMin = ((selectedMinute + delta) % 60 + 60) % 60;
        onChangeMinute(nextMin);
    };

    const handleAddRepeatHour = () => {
        // Pick the next unused hour after the current one
        let candidate = (activeHour24 + 1) % 24;
        for (let i = 0; i < 24; i++) {
            const tryHour = (activeHour24 + 1 + i) % 24;
            if (!safeHours.includes(tryHour)) {
                candidate = tryHour;
                break;
            }
        }
        if (safeHours.includes(candidate)) return;
        const updated = [...safeHours, candidate].sort((a, b) => a - b);
        onChangeHours(updated);
        setActiveIndex(updated.indexOf(candidate));
    };

    const handleRemoveHour = (hourToRemove: number) => {
        if (safeHours.length <= 1) return;
        const updated = safeHours.filter((h) => h !== hourToRemove);
        onChangeHours(updated);
        setActiveIndex((prev) => Math.max(0, Math.min(prev, updated.length - 1)));
    };

    const prevHour12 = ((hour12 - 2 + 12) % 12) + 1;
    const nextHour12 = (hour12 % 12) + 1;
    const prevMinute = (selectedMinute + 59) % 60;
    const nextMinute = (selectedMinute + 1) % 60;

    return (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-[#16161A] p-4 space-y-3">
            {/* Top Bar */}
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                    <Clock size={14} className="text-[#004C4B] dark:text-[#00E5A3]" />
                    Execution Time
                </span>
                <span className="text-xs font-mono font-bold text-[#004C4B] dark:text-[#00E5A3] bg-[#E8F2EF] dark:bg-[#102A27] px-2.5 py-0.5 rounded-full">
                    {format12HourLabel(activeHour24, selectedMinute)}
                </span>
            </div>

            {/* Alarm Drum Picker */}
            <div className="flex items-center justify-center gap-3 sm:gap-4 py-2 select-none">
                {/* Hour Column */}
                <div
                    onWheel={(e) => {
                        e.preventDefault();
                        stepHour12(e.deltaY > 0 ? 1 : -1);
                    }}
                    className="flex flex-col items-center w-20"
                >
                    <button
                        type="button"
                        onClick={() => stepHour12(-1)}
                        aria-label="Previous hour"
                        className="p-1 text-gray-400 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                    >
                        <ChevronUp size={18} />
                    </button>

                    <button
                        type="button"
                        onClick={() => stepHour12(-1)}
                        className="text-sm font-mono text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 py-0.5 cursor-pointer"
                    >
                        {String(prevHour12).padStart(2, "0")}
                    </button>

                    <div className="w-full my-1 py-1.5 rounded-xl bg-white dark:bg-[#222228] border border-[#004C4B]/25 dark:border-[#00E5A3]/30 shadow-xs text-center">
                        <input
                            type="number"
                            min={1}
                            max={12}
                            value={String(hour12).padStart(2, "0")}
                            onChange={(e) => {
                                const val = Number(e.target.value);
                                if (val >= 1 && val <= 12) {
                                    updateActiveHour24(to24Hour(val, period));
                                }
                            }}
                            aria-label="Hour"
                            className="w-full text-center text-2xl sm:text-3xl font-bold font-mono text-[#004C4B] dark:text-[#00E5A3] bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => stepHour12(1)}
                        className="text-sm font-mono text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 py-0.5 cursor-pointer"
                    >
                        {String(nextHour12).padStart(2, "0")}
                    </button>

                    <button
                        type="button"
                        onClick={() => stepHour12(1)}
                        aria-label="Next hour"
                        className="p-1 text-gray-400 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                    >
                        <ChevronDown size={18} />
                    </button>
                </div>

                {/* Colon */}
                <span className="text-2xl sm:text-3xl font-bold text-gray-400 dark:text-gray-500 pb-1">
                    :
                </span>

                {/* Minute Column */}
                <div
                    onWheel={(e) => {
                        e.preventDefault();
                        stepMinute(e.deltaY > 0 ? 1 : -1);
                    }}
                    className="flex flex-col items-center w-20"
                >
                    <button
                        type="button"
                        onClick={() => stepMinute(-1)}
                        aria-label="Previous minute"
                        className="p-1 text-gray-400 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                    >
                        <ChevronUp size={18} />
                    </button>

                    <button
                        type="button"
                        onClick={() => stepMinute(-1)}
                        className="text-sm font-mono text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 py-0.5 cursor-pointer"
                    >
                        {String(prevMinute).padStart(2, "0")}
                    </button>

                    <div className="w-full my-1 py-1.5 rounded-xl bg-white dark:bg-[#222228] border border-[#004C4B]/25 dark:border-[#00E5A3]/30 shadow-xs text-center">
                        <input
                            type="number"
                            min={0}
                            max={59}
                            value={String(selectedMinute).padStart(2, "0")}
                            onChange={(e) => {
                                const val = Number(e.target.value);
                                if (!Number.isNaN(val)) {
                                    onChangeMinute(Math.max(0, Math.min(59, val)));
                                }
                            }}
                            aria-label="Minute"
                            className="w-full text-center text-2xl sm:text-3xl font-bold font-mono text-[#004C4B] dark:text-[#00E5A3] bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={() => stepMinute(1)}
                        className="text-sm font-mono text-gray-400 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-400 py-0.5 cursor-pointer"
                    >
                        {String(nextMinute).padStart(2, "0")}
                    </button>

                    <button
                        type="button"
                        onClick={() => stepMinute(1)}
                        aria-label="Next minute"
                        className="p-1 text-gray-400 hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                    >
                        <ChevronDown size={18} />
                    </button>
                </div>

                {/* AM / PM Switcher */}
                <div className="flex flex-col gap-1.5 ml-1">
                    {(["AM", "PM"] as const).map((p) => {
                        const isActive = period === p;
                        return (
                            <button
                                key={p}
                                type="button"
                                onClick={() => togglePeriod(p)}
                                className={`px-3 py-2 rounded-xl text-xs font-bold tracking-wide transition cursor-pointer border ${
                                    isActive
                                        ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] border-[#004C4B] dark:border-[#00E5A3] shadow-xs"
                                        : "bg-white dark:bg-[#222228] text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-gray-400"
                                }`}
                            >
                                {p}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Quick Minute Presets */}
            <div className="flex items-center justify-center gap-1.5">
                {[0, 15, 30, 45].map((m) => (
                    <button
                        key={m}
                        type="button"
                        onClick={() => onChangeMinute(m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition cursor-pointer ${
                            selectedMinute === m
                                ? "bg-[#004C4B]/15 dark:bg-[#00E5A3]/15 text-[#004C4B] dark:text-[#00E5A3]"
                                : "text-gray-500 dark:text-gray-400 hover:bg-gray-200/60 dark:hover:bg-gray-800"
                        }`}
                    >
                        :{String(m).padStart(2, "0")}
                    </button>
                ))}
            </div>

            {/* Scheduled Times Chips + Add Multiple Hours */}
            <div className="pt-2.5 border-t border-gray-200/80 dark:border-gray-800 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-gray-500 dark:text-gray-400 mr-1">
                    Active Times:
                </span>
                {safeHours.map((h, idx) => {
                    const isEditing = idx === clampedIndex;
                    return (
                        <div
                            key={h}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-mono font-semibold border transition ${
                                isEditing
                                    ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] border-[#004C4B] dark:border-[#00E5A3]"
                                    : "bg-white dark:bg-[#222228] text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => setActiveIndex(idx)}
                                className="cursor-pointer"
                            >
                                {format12HourLabel(h, selectedMinute)}
                            </button>
                            {safeHours.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => handleRemoveHour(h)}
                                    aria-label={`Remove ${format12HourLabel(h, selectedMinute)}`}
                                    className="opacity-70 hover:opacity-100 cursor-pointer ml-0.5"
                                >
                                    <X size={11} />
                                </button>
                            )}
                        </div>
                    );
                })}

                {safeHours.length < 24 && (
                    <button
                        type="button"
                        onClick={handleAddRepeatHour}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#004C4B] dark:text-[#00E5A3] hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] transition cursor-pointer"
                    >
                        <Plus size={12} />
                        <span>Add Time</span>
                    </button>
                )}
            </div>
        </div>
    );
}
