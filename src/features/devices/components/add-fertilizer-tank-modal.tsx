"use client";

import { useState, useEffect, useMemo } from "react";
import { X, Droplets, AlertCircle, Loader2 } from "lucide-react";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import {
    addFertilizerTank,
    getFertilizerTypes,
    getFarmDevices,
    getAdminDeviceSetup,
} from "../services/device-service";
import type { FertilizerType } from "../types/device";

interface AddFertilizerTankModalProps {
    deviceId: number;
    farmId: number;
    isOpen: boolean;
    onClose: () => void;
    onTankAdded: () => void;
}

const MAX_CAPACITY = 99999999.99;
const MAX_2_DECIMALS = /^\d+(\.\d{1,2})?$/;

export default function AddFertilizerTankModal({
    deviceId,
    farmId,
    isOpen,
    onClose,
    onTankAdded,
}: AddFertilizerTankModalProps) {
    const [name, setName] = useState("");
    const [fertilizerTypeId, setFertilizerTypeId] = useState("");
    const [capacityLitres, setCapacityLitres] = useState("");
    const [drainLevelLitres, setDrainLevelLitres] = useState("");
    const [levelSensorId, setLevelSensorId] = useState("");
    const [outFlowSensorId, setOutFlowSensorId] = useState("");
    const [outputActuatorId, setOutputActuatorId] = useState("");
    const [circulationActuatorId, setCirculationActuatorId] = useState("");

    const [fertilizerTypes, setFertilizerTypes] = useState<FertilizerType[]>([]);
    const [sensorOptions, setSensorOptions] = useState<SearchableSelectOption[]>([]);
    const [actuatorOptions, setActuatorOptions] = useState<SearchableSelectOption[]>([]);
    const [loadingMeta, setLoadingMeta] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen) return;

        setName("");
        setFertilizerTypeId("");
        setCapacityLitres("");
        setDrainLevelLitres("");
        setLevelSensorId("");
        setOutFlowSensorId("");
        setOutputActuatorId("");
        setCirculationActuatorId("");
        setError(null);

        let cancelled = false;
        setLoadingMeta(true);

        (async () => {
            try {
                const [types, farmDevices] = await Promise.all([
                    getFertilizerTypes().catch(() => [] as FertilizerType[]),
                    farmId > 0 ? getFarmDevices(farmId).catch(() => []) : Promise.resolve([]),
                ]);

                if (cancelled) return;
                setFertilizerTypes(types);
                if (types.length > 0) {
                    setFertilizerTypeId(String(types[0].id));
                }

                const deviceDetailsList = await Promise.all(
                    farmDevices.map((d) => getAdminDeviceSetup(d.id).catch(() => null))
                );

                if (cancelled) return;
                const sensors: SearchableSelectOption[] = [];
                const actuators: SearchableSelectOption[] = [];

                for (const dev of deviceDetailsList) {
                    if (!dev) continue;
                    for (const s of dev.sensors || []) {
                        sensors.push({
                            value: String(s.id),
                            label: s.name,
                            badge: dev.name,
                        });
                    }
                    for (const a of dev.actuators || []) {
                        actuators.push({
                            value: String(a.id),
                            label: a.name,
                            badge: dev.name,
                        });
                    }
                }

                setSensorOptions(sensors);
                setActuatorOptions(actuators);
            } finally {
                if (!cancelled) setLoadingMeta(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [isOpen, farmId]);

    const fertilizerTypeOptions = useMemo<SearchableSelectOption[]>(
        () =>
            fertilizerTypes.map((ft) => ({
                value: String(ft.id),
                label: ft.displayName,
                badge: ft.category,
            })),
        [fertilizerTypes]
    );

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmedName = name.trim();
        if (!trimmedName) {
            setError("Tank name is required.");
            return;
        }
        if (trimmedName.length > 64) {
            setError("Tank name cannot exceed 64 characters.");
            return;
        }

        const typeIdNum = Number(fertilizerTypeId);
        if (!fertilizerTypeId || !Number.isInteger(typeIdNum) || typeIdNum <= 0) {
            setError("Please select a fertilizer type.");
            return;
        }

        const capRaw = capacityLitres.trim();
        if (!capRaw || !MAX_2_DECIMALS.test(capRaw)) {
            setError("Capacity must be a positive number with at most 2 decimal places.");
            return;
        }
        const capNum = Number(capRaw);
        if (!Number.isFinite(capNum) || capNum <= 0 || capNum > MAX_CAPACITY) {
            setError("Capacity must be greater than 0 and at most 99,999,999.99 litres.");
            return;
        }

        let drainNum: number | null = null;
        const drainRaw = drainLevelLitres.trim();
        if (drainRaw !== "") {
            if (!MAX_2_DECIMALS.test(drainRaw)) {
                setError("Drain level must be a valid number with at most 2 decimal places.");
                return;
            }
            const parsedDrain = Number(drainRaw);
            if (!Number.isFinite(parsedDrain) || parsedDrain < 0 || parsedDrain >= capNum) {
                setError("Drain level must be from 0 up to (less than) capacity.");
                return;
            }
            drainNum = parsedDrain;
        }

        setSubmitting(true);
        try {
            await addFertilizerTank(deviceId, {
                name: trimmedName,
                fertilizerTypeId: typeIdNum,
                capacityLitres: capNum,
                drainLevelLitres: drainNum,
                levelSensorId: levelSensorId ? Number(levelSensorId) : null,
                outFlowSensorId: outFlowSensorId ? Number(outFlowSensorId) : null,
                outputActuatorId: outputActuatorId ? Number(outputActuatorId) : null,
                circulationActuatorId: circulationActuatorId ? Number(circulationActuatorId) : null,
            });
            onTankAdded();
            onClose();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to add fertilizer tank");
        } finally {
            setSubmitting(false);
        }
    };

    const inputClass =
        "w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition disabled:opacity-50";

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-fertilizer-tank-title"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-lg rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all max-h-[90dvh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Droplets size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="add-fertilizer-tank-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Add fertilizer tank
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Configure a tank on Fertigator Device #{deviceId}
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
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-3 flex items-start gap-2.5 text-xs text-red-600 dark:text-red-400">
                            <AlertCircle size={15} className="shrink-0 mt-0.5" />
                            <span className="flex-1">{error}</span>
                        </div>
                    )}

                    {/* Tank Name */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Tank name <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            disabled={submitting}
                            maxLength={64}
                            placeholder="e.g. Tank A - NPK"
                            required
                            className={inputClass}
                        />
                        <p className="text-[11px] text-gray-400 mt-1">
                            Unique name among this device&apos;s tanks (max 64 characters).
                        </p>
                    </div>

                    {/* Fertilizer Type */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Fertilizer type <span className="text-red-500">*</span>
                        </label>
                        {loadingMeta ? (
                            <div className="w-full rounded-full border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#1A1A1E] px-4 py-2.5 text-xs text-gray-400 flex items-center gap-2">
                                <Loader2 size={13} className="animate-spin" />
                                Loading fertilizer types...
                            </div>
                        ) : (
                            <SearchableSelect
                                value={fertilizerTypeId}
                                onChange={setFertilizerTypeId}
                                options={fertilizerTypeOptions}
                                placeholder="Select fertilizer type"
                                searchPlaceholder="Search fertilizer type..."
                                selectedTitle="Selected Fertilizer Type"
                                availableTitle="Available Fertilizer Types"
                                disabled={submitting}
                            />
                        )}
                    </div>

                    {/* Capacity & Drain Level */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Capacity (Litres) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                max={MAX_CAPACITY}
                                value={capacityLitres}
                                onChange={(e) => setCapacityLitres(e.target.value)}
                                disabled={submitting}
                                placeholder="e.g. 500"
                                required
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Drain level (Litres)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={drainLevelLitres}
                                onChange={(e) => setDrainLevelLitres(e.target.value)}
                                disabled={submitting}
                                placeholder="Optional"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    {/* Optional Linked Parts */}
                    <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                            Linked Farm Sensors &amp; Actuators (Optional)
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                                    Level sensor
                                </label>
                                <SearchableSelect
                                    value={levelSensorId}
                                    onChange={setLevelSensorId}
                                    options={sensorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search sensor..."
                                    selectedTitle="Selected Level Sensor"
                                    availableTitle="Farm Sensors"
                                    allowClear
                                    disabled={submitting || loadingMeta}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                                    Out-flow sensor
                                </label>
                                <SearchableSelect
                                    value={outFlowSensorId}
                                    onChange={setOutFlowSensorId}
                                    options={sensorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search sensor..."
                                    selectedTitle="Selected Out-Flow Sensor"
                                    availableTitle="Farm Sensors"
                                    allowClear
                                    disabled={submitting || loadingMeta}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                                    Output actuator
                                </label>
                                <SearchableSelect
                                    value={outputActuatorId}
                                    onChange={setOutputActuatorId}
                                    options={actuatorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search actuator..."
                                    selectedTitle="Selected Output Actuator"
                                    availableTitle="Farm Actuators"
                                    allowClear
                                    disabled={submitting || loadingMeta}
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-medium text-gray-500 dark:text-gray-400 mb-1">
                                    Circulation actuator
                                </label>
                                <SearchableSelect
                                    value={circulationActuatorId}
                                    onChange={setCirculationActuatorId}
                                    options={actuatorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search actuator..."
                                    selectedTitle="Selected Circulation Actuator"
                                    availableTitle="Farm Actuators"
                                    allowClear
                                    disabled={submitting || loadingMeta}
                                />
                            </div>
                        </div>
                    </div>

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
                            disabled={submitting || !name.trim() || !fertilizerTypeId}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-6 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-50 transition cursor-pointer shadow-xs"
                        >
                            {submitting && <Loader2 size={13} className="animate-spin" />}
                            <span>{submitting ? "Adding tank..." : "Add tank"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
