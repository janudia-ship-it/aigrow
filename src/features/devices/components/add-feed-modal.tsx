"use client";

import { useState, useEffect, useMemo } from "react";
import { X, Droplets, AlertCircle, Loader2 } from "lucide-react";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { useFarmZones } from "@/features/farms/hooks/use-farm-zones";
import {
    addFeed,
    getFarmDevices,
    getAdminDeviceSetup,
} from "../services/device-service";

interface AddFeedModalProps {
    deviceId: number;
    farmId: number;
    isOpen: boolean;
    onClose: () => void;
    onFeedAdded: () => void;
}

const MAX_CAPACITY = 99999999;

export default function AddFeedModal({
    deviceId,
    farmId,
    isOpen,
    onClose,
    onFeedAdded,
}: AddFeedModalProps) {
    const { zones } = useFarmZones(isOpen && farmId > 0 ? farmId : null);

    const [feedType, setFeedType] = useState<"Nft" | "Feed" | "Outlet">("Nft");
    const [capacityLitres, setCapacityLitres] = useState("");
    const [drainLevelLitres, setDrainLevelLitres] = useState("");
    const [zoneId, setZoneId] = useState("");
    const [blockId, setBlockId] = useState("");

    const [levelSensorId, setLevelSensorId] = useState("");
    const [inFlowSensorId, setInFlowSensorId] = useState("");
    const [outFlowSensorId, setOutFlowSensorId] = useState("");
    const [inputActuatorId, setInputActuatorId] = useState("");
    const [outputActuatorId, setOutputActuatorId] = useState("");
    const [circulationActuatorId, setCirculationActuatorId] = useState("");

    const [sensorOptions, setSensorOptions] = useState<SearchableSelectOption[]>([]);
    const [actuatorOptions, setActuatorOptions] = useState<SearchableSelectOption[]>([]);
    const [loadingMeta, setLoadingMeta] = useState(false);

    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const selectedZone = useMemo(
        () => zones.find((z) => String(z.id) === zoneId) || null,
        [zones, zoneId]
    );
    const availableBlocks = selectedZone?.blocks || [];

    useEffect(() => {
        if (!isOpen) return;

        setFeedType("Nft");
        setCapacityLitres("");
        setDrainLevelLitres("");
        setZoneId("");
        setBlockId("");
        setLevelSensorId("");
        setInFlowSensorId("");
        setOutFlowSensorId("");
        setInputActuatorId("");
        setOutputActuatorId("");
        setCirculationActuatorId("");
        setError(null);

        if (farmId <= 0) return;

        let cancelled = false;
        setLoadingMeta(true);

        (async () => {
            try {
                const farmDevices = await getFarmDevices(farmId).catch(() => []);
                if (cancelled) return;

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

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const capRaw = capacityLitres.trim();
        if (!capRaw) {
            setError("Capacity is required.");
            return;
        }
        const capNum = Number(capRaw);
        if (!Number.isInteger(capNum) || capNum <= 0 || capNum > MAX_CAPACITY) {
            setError("Capacity must be a whole number between 1 and 99,999,999.");
            return;
        }

        let drainNum: number | null = null;
        const drainRaw = drainLevelLitres.trim();
        if (drainRaw !== "") {
            const parsedDrain = Number(drainRaw);
            if (!Number.isInteger(parsedDrain) || parsedDrain < 0 || parsedDrain >= capNum) {
                setError("Drain level must be a whole number from 0 up to (less than) capacity.");
                return;
            }
            drainNum = parsedDrain;
        }

        setSubmitting(true);
        try {
            await addFeed(deviceId, {
                feedType,
                capacityLitres: capNum,
                drainLevelLitres: drainNum,
                area: {
                    zoneId: zoneId ? Number(zoneId) : null,
                    blockId: zoneId && blockId ? Number(blockId) : null,
                },
                levelSensorId: levelSensorId ? Number(levelSensorId) : null,
                inFlowSensorId: inFlowSensorId ? Number(inFlowSensorId) : null,
                outFlowSensorId: outFlowSensorId ? Number(outFlowSensorId) : null,
                inputActuatorId: inputActuatorId ? Number(inputActuatorId) : null,
                outputActuatorId: outputActuatorId ? Number(outputActuatorId) : null,
                circulationActuatorId: circulationActuatorId
                    ? Number(circulationActuatorId)
                    : null,
            });
            onFeedAdded();
            onClose();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to add feed");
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
            aria-labelledby="add-feed-title"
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
                                id="add-feed-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Add feed
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Configure an NFT, Feed tank, or Outlet on Device #{deviceId}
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

                    {/* Feed Type Toggle */}
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Feed type <span className="text-red-500">*</span>
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 rounded-full bg-gray-100 dark:bg-[#1C1C1E] p-1">
                            {(
                                [
                                    { value: "Nft", label: "NFT tank" },
                                    { value: "Feed", label: "Feed tank" },
                                    { value: "Outlet", label: "Outlet" },
                                ] as const
                            ).map((t) => {
                                const active = feedType === t.value;
                                return (
                                    <button
                                        key={t.value}
                                        type="button"
                                        disabled={submitting}
                                        onClick={() => setFeedType(t.value)}
                                        className={`py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                                            active
                                                ? "bg-[#004C4B] text-white dark:bg-[#00E5A3] dark:text-[#001A1A] shadow-xs"
                                                : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                );
                            })}
                        </div>
                        <p className="text-[11px] text-gray-400 mt-1">
                            Feed type cannot be changed once created.
                        </p>
                    </div>

                    {/* Capacity & Drain Level */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Capacity (Litres) <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                step="1"
                                min="1"
                                max={MAX_CAPACITY}
                                value={capacityLitres}
                                onChange={(e) => setCapacityLitres(e.target.value)}
                                disabled={submitting}
                                required
                                placeholder="e.g. 1000"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Drain level (Litres)
                            </label>
                            <input
                                type="number"
                                step="1"
                                min="0"
                                value={drainLevelLitres}
                                onChange={(e) => setDrainLevelLitres(e.target.value)}
                                disabled={submitting}
                                placeholder="Optional"
                                className={inputClass}
                            />
                        </div>
                    </div>

                    {/* Served Area */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Zone <span className="text-[11px] font-normal text-gray-400">(Blank = Whole Farm)</span>
                            </label>
                            <SearchableSelect
                                value={zoneId}
                                onChange={(val) => {
                                    setZoneId(val);
                                    setBlockId("");
                                }}
                                options={zones.map((z) => ({ value: String(z.id), label: z.name }))}
                                placeholder="Whole Farm"
                                searchPlaceholder="Search zone..."
                                selectedTitle="Selected Zone"
                                availableTitle="Available Zones"
                                allowClear
                                disabled={submitting}
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Block <span className="text-[11px] font-normal text-gray-400">(Optional)</span>
                            </label>
                            <SearchableSelect
                                value={blockId}
                                onChange={setBlockId}
                                options={availableBlocks.map((b) => ({ value: String(b.id), label: b.name }))}
                                placeholder="Whole Zone"
                                searchPlaceholder="Search block..."
                                selectedTitle="Selected Block"
                                availableTitle="Available Blocks"
                                allowClear
                                disabled={submitting || !zoneId || availableBlocks.length === 0}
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
                                    In-flow sensor
                                </label>
                                <SearchableSelect
                                    value={inFlowSensorId}
                                    onChange={setInFlowSensorId}
                                    options={sensorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search sensor..."
                                    selectedTitle="Selected In-Flow Sensor"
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
                                    Input actuator
                                </label>
                                <SearchableSelect
                                    value={inputActuatorId}
                                    onChange={setInputActuatorId}
                                    options={actuatorOptions}
                                    placeholder="None"
                                    searchPlaceholder="Search actuator..."
                                    selectedTitle="Selected Input Actuator"
                                    availableTitle="Farm Actuators"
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
                            disabled={submitting || !capacityLitres.trim()}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-6 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-50 transition cursor-pointer shadow-xs"
                        >
                            {submitting && <Loader2 size={13} className="animate-spin" />}
                            <span>{submitting ? "Adding feed..." : "Add feed"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
