"use client";

import { useState, useEffect, useMemo } from "react";
import {
    X,
    AlertCircle,
    Loader2,
    Plus,
    Trash2,
    ArrowUp,
    ArrowDown,
    FlaskConical,
} from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { addRecipe, updateRecipe } from "../services/device-service";
import type {
    FertigationRecipe,
    FertilizerTankSummary,
    RecipePayload,
    RecipeStepInput,
    RecipeStepMode,
} from "../types/device";

type DosingMode = "Ec" | "Rate" | "Ratio" | "Time";

interface StepDraft {
    key: string;
    isPh: boolean;
    fertilizerTankId: string;
    value: string;
    low: string;
    high: string;
}

interface RecipeFormModalProps {
    deviceId: number;
    recipe?: FertigationRecipe | null;
    fertilizerTanks: FertilizerTankSummary[];
    isOpen: boolean;
    onClose: () => void;
    onSaved: () => void;
}

const DOSING_MODES: { value: DosingMode; label: string; unit: string; hint: string }[] = [
    { value: "Ec", label: "EC", unit: "mS/cm", hint: "0.1 – 6 mS/cm (steps add up)" },
    { value: "Rate", label: "Rate", unit: "ml/L", hint: "1 – 1000 ml per litre" },
    { value: "Ratio", label: "Ratio", unit: "parts water", hint: "1 part fertilizer to 1 – 10 parts water" },
    { value: "Time", label: "Time", unit: "sec", hint: "1 – 3600 whole seconds" },
];

function hasAtMostTwoDecimals(numStr: string): boolean {
    const trimmed = numStr.trim();
    if (!trimmed) return true;
    return /^\d+(\.\d{1,2})?$/.test(trimmed);
}

function createEmptyStep(isPh = false): StepDraft {
    return {
        key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        isPh,
        fertilizerTankId: "",
        value: "",
        low: "",
        high: "",
    };
}

export default function RecipeFormModal({
    deviceId,
    recipe = null,
    fertilizerTanks,
    isOpen,
    onClose,
    onSaved,
}: RecipeFormModalProps) {
    const isEdit = !!recipe;

    const [name, setName] = useState("");
    const [dosingMode, setDosingMode] = useState<DosingMode>("Ec");
    const [finalEc, setFinalEc] = useState("");
    const [steps, setSteps] = useState<StepDraft[]>([createEmptyStep(false)]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const ecTanks = useMemo(
        () => fertilizerTanks.filter((t) => t.fertilizerCategory === "Ec"),
        [fertilizerTanks]
    );
    const inputClass =
        "w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition";
    const hasPhTank = useMemo(
        () =>
            fertilizerTanks.some(
                (t) => t.fertilizerCategory === "Acid" || t.fertilizerCategory === "Base"
            ),
        [fertilizerTanks]
    );

    useEffect(() => {
        if (!isOpen) return;
        setError(null);

        if (recipe) {
            setName(recipe.name);
            const firstNonPh = recipe.steps.find(
                (s) => s.mode !== "Ph"
            );
            const initialMode: DosingMode =
                firstNonPh &&
                (firstNonPh.mode === "Ec" ||
                    firstNonPh.mode === "Rate" ||
                    firstNonPh.mode === "Ratio" ||
                    firstNonPh.mode === "Time")
                    ? firstNonPh.mode
                    : "Ec";
            setDosingMode(initialMode);
            setFinalEc(
                initialMode === "Ratio" && recipe.finalEc !== null
                    ? String(recipe.finalEc)
                    : ""
            );
            setSteps(
                recipe.steps.length > 0
                    ? recipe.steps.map((s, idx) => ({
                          key: `step-${s.number}-${idx}`,
                          isPh: s.mode === "Ph",
                          fertilizerTankId: s.tank ? String(s.tank.id) : "",
                          value: s.value !== null ? String(s.value) : "",
                          low: s.low !== null ? String(s.low) : "",
                          high: s.high !== null ? String(s.high) : "",
                      }))
                    : [createEmptyStep(false)]
            );
        } else {
            setName("");
            setDosingMode("Ec");
            setFinalEc("");
            setSteps([createEmptyStep(false)]);
        }
    }, [isOpen, recipe]);

    if (!isOpen) return null;

    const phStepIndex = steps.findIndex((s) => s.isPh);
    const hasNonPhStep = steps.some((s) => !s.isPh);
    const activeModeConfig =
        DOSING_MODES.find((m) => m.value === dosingMode) ?? DOSING_MODES[0];

    const handleAddStep = () => {
        if (steps.length >= 5) return;
        setSteps((prev) => [...prev, createEmptyStep(false)]);
    };

    const handleRemoveStep = (idx: number) => {
        if (steps.length <= 1) return;
        setSteps((prev) => prev.filter((_, i) => i !== idx));
    };

    const handleMoveStep = (idx: number, direction: -1 | 1) => {
        const target = idx + direction;
        if (target < 0 || target >= steps.length) return;
        setSteps((prev) => {
            const copy = [...prev];
            const [item] = copy.splice(idx, 1);
            copy.splice(target, 0, item);
            return copy;
        });
    };

    const updateStep = (idx: number, patch: Partial<StepDraft>) => {
        setSteps((prev) =>
            prev.map((step, i) => (i === idx ? { ...step, ...patch } : step))
        );
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Recipe name is required.");
            return;
        }
        if (trimmedName.length > 64) {
            setError("Recipe name must be at most 64 characters.");
            return;
        }
        if (steps.length < 1 || steps.length > 5) {
            setError("A recipe must have between 1 and 5 steps.");
            return;
        }

        // Validate finalEc
        let parsedFinalEc: number | null = null;
        if (dosingMode === "Ratio" && hasNonPhStep && finalEc.trim() !== "") {
            if (!hasAtMostTwoDecimals(finalEc)) {
                setError("Final EC must have at most 2 decimal places.");
                return;
            }
            const ecNum = Number(finalEc);
            if (!Number.isFinite(ecNum) || ecNum < 0.1 || ecNum > 6) {
                setError("Final EC must be between 0.1 and 6 mS/cm.");
                return;
            }
            parsedFinalEc = ecNum;
        }

        const usedTankIds = new Set<number>();
        const builtSteps: RecipeStepInput[] = [];
        let phCount = 0;

        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const stepLabel = `Step ${i + 1}`;

            if (step.isPh) {
                phCount += 1;
                if (phCount > 1) {
                    setError("A recipe can have at most one pH step.");
                    return;
                }
                if (!hasPhTank) {
                    setError(
                        "A pH step requires an Acid or Base fertilizer tank on this fertigator."
                    );
                    return;
                }
                if (step.low.trim() === "" || step.high.trim() === "") {
                    setError(`${stepLabel}: Both low and high pH values are required.`);
                    return;
                }
                if (!hasAtMostTwoDecimals(step.low) || !hasAtMostTwoDecimals(step.high)) {
                    setError(`${stepLabel}: pH values must have at most 2 decimal places.`);
                    return;
                }
                const lowNum = Number(step.low);
                const highNum = Number(step.high);
                if (
                    !Number.isFinite(lowNum) ||
                    !Number.isFinite(highNum) ||
                    lowNum < 0 ||
                    highNum > 12 ||
                    lowNum >= highNum
                ) {
                    setError(
                        `${stepLabel}: pH range must be between 0 and 12 with Low below High.`
                    );
                    return;
                }

                builtSteps.push({
                    mode: "Ph" satisfies RecipeStepMode,
                    fertilizerTankId: null,
                    value: null,
                    low: lowNum,
                    high: highNum,
                });
                continue;
            }

            // Dosing step (Ec, Rate, Ratio, Time)
            const tankId = Number(step.fertilizerTankId);
            if (!step.fertilizerTankId || !Number.isInteger(tankId) || tankId <= 0) {
                setError(`${stepLabel}: Please select an EC fertilizer tank.`);
                return;
            }
            if (usedTankIds.has(tankId)) {
                setError(`${stepLabel}: Each fertilizer tank can only be used once per recipe.`);
                return;
            }
            usedTankIds.add(tankId);

            if (step.value.trim() === "") {
                setError(`${stepLabel}: Value is required.`);
                return;
            }

            const valNum = Number(step.value);
            if (dosingMode === "Time") {
                if (!Number.isInteger(valNum) || valNum < 1 || valNum > 3600) {
                    setError(`${stepLabel}: Time must be a whole number between 1 and 3600 seconds.`);
                    return;
                }
            } else {
                if (!hasAtMostTwoDecimals(step.value)) {
                    setError(`${stepLabel}: Value must have at most 2 decimal places.`);
                    return;
                }
                if (dosingMode === "Ec" && (!Number.isFinite(valNum) || valNum < 0.1 || valNum > 6)) {
                    setError(`${stepLabel}: EC must be between 0.1 and 6 mS/cm.`);
                    return;
                }
                if (dosingMode === "Rate" && (!Number.isFinite(valNum) || valNum < 1 || valNum > 1000)) {
                    setError(`${stepLabel}: Rate must be between 1 and 1000 ml/L.`);
                    return;
                }
                if (dosingMode === "Ratio" && (!Number.isFinite(valNum) || valNum < 1 || valNum > 10)) {
                    setError(`${stepLabel}: Ratio must be between 1 and 10 parts water.`);
                    return;
                }
            }

            builtSteps.push({
                mode: dosingMode,
                fertilizerTankId: tankId,
                value: valNum,
                low: null,
                high: null,
            });
        }

        const payload: RecipePayload = {
            name: trimmedName,
            finalEc: parsedFinalEc,
            steps: builtSteps,
        };

        setSubmitting(true);
        try {
            if (isEdit && recipe) {
                await updateRecipe(recipe.id, payload);
            } else {
                await addRecipe(deviceId, payload);
            }
            onSaved();
            onClose();
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : isEdit
                    ? "Failed to update recipe"
                    : "Failed to add recipe"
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
            aria-labelledby="recipe-modal-title"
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
                            <FlaskConical size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="recipe-modal-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                {isEdit ? "Update recipe" : "Add recipe"}
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {isEdit
                                    ? "Update recipe name, dosing mode, or steps (creates a new version on change)"
                                    : "Configure 1 to 5 dosing steps for this fertigator"}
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

                    {/* Recipe Name */}
                    <div>
                        <label
                            htmlFor="recipe-name-input"
                            className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                            Recipe Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="recipe-name-input"
                            type="text"
                            maxLength={64}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Vegetative Mix A"
                            className={inputClass}
                        />
                    </div>

                    {/* Dosing Mode */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Dosing Mode <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-4 gap-1.5 rounded-full bg-gray-100 dark:bg-[#1C1C1E] p-1">
                            {DOSING_MODES.map((m) => {
                                const active = dosingMode === m.value;
                                return (
                                    <button
                                        key={m.value}
                                        type="button"
                                        onClick={() => {
                                            setDosingMode(m.value);
                                            if (m.value !== "Ratio") setFinalEc("");
                                        }}
                                        className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                                            active
                                                ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] shadow-xs"
                                                : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                        }`}
                                    >
                                        {m.label}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="mt-1 text-[11px] text-gray-400">
                            {activeModeConfig.hint}
                        </p>
                    </div>

                    {/* Final EC (Ratio mode only) */}
                    {dosingMode === "Ratio" && hasNonPhStep && (
                        <div>
                            <label
                                htmlFor="recipe-final-ec-input"
                                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                            >
                                Final EC (optional, mS/cm)
                            </label>
                            <input
                                id="recipe-final-ec-input"
                                type="number"
                                step="0.01"
                                min="0.1"
                                max="6"
                                value={finalEc}
                                onChange={(e) => setFinalEc(e.target.value)}
                                placeholder="0.1 – 6.0"
                                className={inputClass}
                            />
                        </div>
                    )}

                    {/* Steps Builder */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                                Steps ({steps.length} / 5)
                            </span>
                            {steps.length < 5 && (
                                <button
                                    type="button"
                                    onClick={handleAddStep}
                                    className="inline-flex items-center gap-1 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1C1C1E] px-3 py-1 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                                >
                                    <Plus size={13} />
                                    <span>Add step</span>
                                </button>
                            )}
                        </div>

                        <div className="space-y-3">
                            {steps.map((step, idx) => {
                                const canTogglePh = step.isPh || phStepIndex === -1;
                                const selectedElsewhere = new Set(
                                    steps
                                        .filter((_, i) => i !== idx && !steps[i].isPh)
                                        .map((s) => s.fertilizerTankId)
                                        .filter(Boolean)
                                );
                                const tankOptions = ecTanks
                                    .filter(
                                        (t) =>
                                            !selectedElsewhere.has(String(t.id)) ||
                                            String(t.id) === step.fertilizerTankId
                                    )
                                    .map((t) => ({
                                        value: String(t.id),
                                        label:
                                            t.fertilizerTypeName &&
                                            t.fertilizerTypeName.trim().toLowerCase() !== t.name.trim().toLowerCase()
                                                ? `${t.name} (${t.fertilizerTypeName})`
                                                : t.name,
                                    }));

                                return (
                                    <div
                                        key={step.key}
                                        className="rounded-xl border border-gray-200 dark:border-gray-800 bg-[#EEF4F1]/50 dark:bg-[#142623]/50 p-3.5 space-y-3"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] text-white dark:text-[#001A1A] text-xs font-bold">
                                                    {idx + 1}
                                                </span>
                                                <span className="text-xs font-semibold text-gray-800 dark:text-gray-100">
                                                    {step.isPh
                                                        ? "pH Adjustment"
                                                        : `${activeModeConfig.label} Dosing`}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1">
                                                {canTogglePh && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateStep(idx, {
                                                                isPh: !step.isPh,
                                                                fertilizerTankId: "",
                                                                value: "",
                                                                low: "",
                                                                high: "",
                                                            })
                                                        }
                                                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
                                                            step.isPh
                                                                ? "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                                                                : "bg-white dark:bg-[#1C1C1E] text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-[#004C4B]/50"
                                                        }`}
                                                    >
                                                        {step.isPh ? "Switch to Dosing" : "Use as pH Step"}
                                                    </button>
                                                )}

                                                <button
                                                    type="button"
                                                    onClick={() => handleMoveStep(idx, -1)}
                                                    disabled={idx === 0}
                                                    aria-label="Move step up"
                                                    className="p-1 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                                >
                                                    <ArrowUp size={13} />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleMoveStep(idx, 1)}
                                                    disabled={idx === steps.length - 1}
                                                    aria-label="Move step down"
                                                    className="p-1 rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                                >
                                                    <ArrowDown size={13} />
                                                </button>
                                                {steps.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveStep(idx)}
                                                        aria-label="Remove step"
                                                        className="p-1 rounded-full text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                                                    >
                                                        <Trash2 size={13} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>

                                        {step.isPh ? (
                                            <div className="space-y-2">
                                                {!hasPhTank && (
                                                    <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                                        No Acid or Base tank found on this fertigator. Add one before saving a pH step.
                                                    </p>
                                                )}
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                            Low pH (0 – 12)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            max="12"
                                                            value={step.low}
                                                            onChange={(e) =>
                                                                updateStep(idx, { low: e.target.value })
                                                            }
                                                            placeholder="e.g. 5.5"
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                            High pH (0 – 12)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            max="12"
                                                            value={step.high}
                                                            onChange={(e) =>
                                                                updateStep(idx, { high: e.target.value })
                                                            }
                                                            placeholder="e.g. 6.5"
                                                            className={inputClass}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                <div>
                                                    <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                        EC Fertilizer Tank
                                                    </label>
                                                    <SearchableSelect
                                                        value={step.fertilizerTankId}
                                                        onChange={(val) =>
                                                            updateStep(idx, {
                                                                fertilizerTankId: val,
                                                            })
                                                        }
                                                        options={tankOptions}
                                                        placeholder={
                                                            ecTanks.length === 0
                                                                ? "No EC tanks available"
                                                                : "Select EC tank..."
                                                        }
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-300 mb-1.5">
                                                        Value ({activeModeConfig.unit})
                                                    </label>
                                                    <input
                                                        type="number"
                                                        step={dosingMode === "Time" ? "1" : "0.01"}
                                                        min={
                                                            dosingMode === "Ec" ? "0.1" : "1"
                                                        }
                                                        max={
                                                            dosingMode === "Ec"
                                                                ? "6"
                                                                : dosingMode === "Rate"
                                                                ? "1000"
                                                                : dosingMode === "Ratio"
                                                                ? "10"
                                                                : "3600"
                                                        }
                                                        value={step.value}
                                                        onChange={(e) =>
                                                            updateStep(idx, {
                                                                value: e.target.value,
                                                            })
                                                        }
                                                        placeholder={activeModeConfig.unit}
                                                        className={inputClass}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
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
                                    : "Add recipe"}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
