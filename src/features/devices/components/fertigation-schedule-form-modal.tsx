"use client";

import { useState, useEffect, useMemo } from "react";
import { X, AlertCircle, Loader2, Calendar } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import AlarmTimePicker from "./alarm-time-picker";
import {
    addFertigationSchedule,
    updateFertigationSchedule,
} from "../services/device-service";
import {
    SCHEDULE_WEEKDAYS,
    parseFertigationCronParts,
    buildFertigationCronExpression,
} from "../utils/fertigation-cron";
import type {
    FertigatorFeed,
    FertigatorFeedSummary,
    FertigationRecipe,
    FertigationSchedule,
    FertigationSchedulePayload,
} from "../types/device";

interface FertigationScheduleFormModalProps {
    feed: (FertigatorFeedSummary | FertigatorFeed) | null;
    feedLabel: string;
    schedule?: FertigationSchedule | null;
    recipes: FertigationRecipe[];
    isOpen: boolean;
    onClose: () => void;
    onSaved: (feedId: number) => void;
}

export default function FertigationScheduleFormModal({
    feed,
    feedLabel,
    schedule = null,
    recipes,
    isOpen,
    onClose,
    onSaved,
}: FertigationScheduleFormModalProps) {
    const isEdit = !!schedule;

    const [name, setName] = useState("");
    const [recipeId, setRecipeId] = useState("");
    const [fillLevelLitres, setFillLevelLitres] = useState("");
    const [startWithDrain, setStartWithDrain] = useState(false);
    const [isEnabled, setIsEnabled] = useState(true);

    // Cron builder state
    const [selectedMinute, setSelectedMinute] = useState<number>(0);
    const [selectedHours, setSelectedHours] = useState<number[]>([6]);
    const [isEveryDay, setIsEveryDay] = useState(true);
    const [selectedWeekdays, setSelectedWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const recipeOptions = useMemo(
        () =>
            recipes.map((r) => ({
                value: String(r.id),
                label: r.name,
            })),
        [recipes]
    );

    const drainLevel =
        feed && "drainLevelLitres" in feed && feed.drainLevelLitres !== null
            ? feed.drainLevelLitres
            : 0;
    const capacityLitres = feed?.capacityLitres ?? null;

    useEffect(() => {
        if (!isOpen) return;
        setError(null);

        if (schedule) {
            setName(schedule.name);
            setRecipeId(String(schedule.recipe.id));
            setFillLevelLitres(String(schedule.fillLevelLitres));
            setStartWithDrain(schedule.startWithDrain);
            setIsEnabled(schedule.isEnabled);

            const parsed = parseFertigationCronParts(schedule.cronExpression);
            setSelectedMinute(parsed.minute);
            setSelectedHours(parsed.hours);
            setIsEveryDay(parsed.isEveryDay);
            setSelectedWeekdays(parsed.weekdays);
        } else {
            setName("");
            setRecipeId(recipes[0] ? String(recipes[0].id) : "");
            setFillLevelLitres(
                capacityLitres !== null ? String(capacityLitres) : ""
            );
            setStartWithDrain(false);
            setIsEnabled(true);
            setSelectedMinute(0);
            setSelectedHours([6]);
            setIsEveryDay(true);
            setSelectedWeekdays([1, 2, 3, 4, 5]);
        }
    }, [isOpen, schedule, recipes, capacityLitres]);

    if (!isOpen || !feed) return null;

    const inputClass =
        "w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition";

    const toggleWeekday = (dayVal: number) => {
        setSelectedWeekdays((prev) =>
            prev.includes(dayVal)
                ? prev.length > 1
                    ? prev.filter((d) => d !== dayVal)
                    : prev
                : [...prev, dayVal]
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Schedule name is required.");
            return;
        }
        if (trimmedName.length > 64) {
            setError("Schedule name must be at most 64 characters.");
            return;
        }

        const parsedRecipeId = Number(recipeId);
        if (!recipeId || !Number.isInteger(parsedRecipeId) || parsedRecipeId <= 0) {
            setError("Please select a recipe.");
            return;
        }

        const parsedFill = Number(fillLevelLitres);
        if (
            fillLevelLitres.trim() === "" ||
            !Number.isInteger(parsedFill) ||
            parsedFill <= 0 ||
            parsedFill > 99999999
        ) {
            setError("Fill level must be a whole number between 1 and 99,999,999 litres.");
            return;
        }
        if (capacityLitres !== null) {
            if (parsedFill <= drainLevel || parsedFill > capacityLitres) {
                setError(
                    `Fill level must be above ${drainLevel.toLocaleString()} L and at most ${capacityLitres.toLocaleString()} L.`
                );
                return;
            }
        }

        if (selectedHours.length === 0) {
            setError("Please select at least one hour.");
            return;
        }
        if (!isEveryDay && selectedWeekdays.length === 0) {
            setError("Please select at least one day of the week.");
            return;
        }

        const cronExpression = buildFertigationCronExpression(
            selectedMinute,
            selectedHours,
            isEveryDay,
            selectedWeekdays
        );

        const payload: FertigationSchedulePayload = {
            name: trimmedName,
            recipeId: parsedRecipeId,
            cronExpression,
            fillLevelLitres: parsedFill,
            startWithDrain,
            isEnabled,
        };

        setSubmitting(true);
        try {
            if (isEdit && schedule) {
                await updateFertigationSchedule(schedule.id, payload);
            } else {
                await addFertigationSchedule(feed.id, payload);
            }
            onSaved(feed.id);
            onClose();
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : isEdit
                    ? "Failed to update fertigation schedule"
                    : "Failed to add fertigation schedule"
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
            aria-labelledby="fertigation-schedule-modal-title"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#102A27] text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Calendar size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="fertigation-schedule-modal-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                {isEdit ? "Update fertigation schedule" : "Add fertigation schedule"}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {feedLabel} ({feed.feedType})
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
                    {error && (
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                            <AlertCircle size={15} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Schedule Name */}
                    <div>
                        <label
                            htmlFor="fert-schedule-name"
                            className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                            Schedule Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="fert-schedule-name"
                            type="text"
                            maxLength={64}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. morning schedule"
                            className={inputClass}
                        />
                    </div>

                    {/* Recipe & Fill Level */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Recipe <span className="text-red-500">*</span>
                            </label>
                            <SearchableSelect
                                value={recipeId}
                                onChange={setRecipeId}
                                options={recipeOptions}
                                placeholder={
                                    recipes.length === 0
                                        ? "No recipes available"
                                        : "Select recipe..."
                                }
                            />
                        </div>
                        <div>
                            <label
                                htmlFor="fert-schedule-fill-level"
                                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                            >
                                Fill Level (Litres) <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="fert-schedule-fill-level"
                                type="number"
                                step="1"
                                min={drainLevel + 1}
                                max={capacityLitres ?? 99999999}
                                value={fillLevelLitres}
                                onChange={(e) => setFillLevelLitres(e.target.value)}
                                placeholder="e.g. 2000"
                                className={inputClass}
                            />
                            {capacityLitres !== null && (
                                <p className="mt-1 text-[11px] text-gray-400">
                                    Valid range: {(drainLevel + 1).toLocaleString()} –{" "}
                                    {capacityLitres.toLocaleString()} L
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Repeat Days */}
                    <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                Repeat Days
                            </label>
                            <div className="flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-[#1C1C1E] p-1">
                                <button
                                    type="button"
                                    onClick={() => setIsEveryDay(true)}
                                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                                        isEveryDay
                                            ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] shadow-xs"
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                    }`}
                                >
                                    Every Day
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setIsEveryDay(false)}
                                    className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                                        !isEveryDay
                                            ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] shadow-xs"
                                            : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                    }`}
                                >
                                    Specific Days
                                </button>
                            </div>
                        </div>

                        {!isEveryDay && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {SCHEDULE_WEEKDAYS.map((day) => {
                                    const active = selectedWeekdays.includes(day.value);
                                    return (
                                        <button
                                            key={day.value}
                                            type="button"
                                            onClick={() => toggleWeekday(day.value)}
                                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                                                active
                                                    ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] border-[#004C4B] dark:border-[#00E5A3]"
                                                    : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-400"
                                            }`}
                                        >
                                            {day.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Execution Time */}
                    <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
                        <AlarmTimePicker
                            selectedHours={selectedHours}
                            selectedMinute={selectedMinute}
                            onChangeHours={setSelectedHours}
                            onChangeMinute={setSelectedMinute}
                        />
                    </div>

                    {/* Toggles: Start with drain & Enabled */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <label className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 px-3.5 py-2.5 cursor-pointer">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                                    Drain first
                                </p>
                                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                    Drain to drain level before filling
                                </p>
                            </div>
                            <input
                                type="checkbox"
                                checked={startWithDrain}
                                onChange={(e) => setStartWithDrain(e.target.checked)}
                                className="h-4 w-4 accent-[#004C4B] dark:accent-[#00E5A3] cursor-pointer shrink-0"
                            />
                        </label>

                        <label className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/40 dark:bg-[#142623]/40 px-3.5 py-2.5 cursor-pointer">
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                                    Enabled
                                </p>
                                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                    Run automatically on schedule
                                </p>
                            </div>
                            <input
                                type="checkbox"
                                checked={isEnabled}
                                onChange={(e) => setIsEnabled(e.target.checked)}
                                className="h-4 w-4 accent-[#004C4B] dark:accent-[#00E5A3] cursor-pointer shrink-0"
                            />
                        </label>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto rounded-full border border-gray-300 dark:border-gray-700 px-5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-5 py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-60 transition cursor-pointer"
                        >
                            {submitting && <Loader2 size={14} className="animate-spin" />}
                            <span>
                                {submitting
                                    ? isEdit
                                        ? "Saving..."
                                        : "Adding..."
                                    : isEdit
                                    ? "Save changes"
                                    : "Add schedule"}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
