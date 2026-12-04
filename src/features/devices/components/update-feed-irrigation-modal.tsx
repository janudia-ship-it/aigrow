"use client";

import { useState, useEffect } from "react";
import { X, Droplets, AlertCircle, Loader2 } from "lucide-react";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import {
    updateFeedIrrigation,
    getFarmDevices,
    getAdminDeviceSetup,
} from "../services/device-service";
import type { FeedIrrigation } from "../types/device";

interface UpdateFeedIrrigationModalProps {
    irrigation: FeedIrrigation | null;
    farmId: number;
    isOpen: boolean;
    onClose: () => void;
    onIrrigationUpdated: () => void;
}

export default function UpdateFeedIrrigationModal({
    irrigation,
    farmId,
    isOpen,
    onClose,
    onIrrigationUpdated,
}: UpdateFeedIrrigationModalProps) {
    const [actuatorId, setActuatorId] = useState("");
    const [actuatorOptions, setActuatorOptions] = useState<SearchableSelectOption[]>([]);
    const [loadingMeta, setLoadingMeta] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen || !irrigation) return;

        setActuatorId(String(irrigation.actuator.id));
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

                const actuators: SearchableSelectOption[] = [];
                for (const dev of deviceDetailsList) {
                    if (!dev) continue;
                    for (const a of dev.actuators || []) {
                        actuators.push({
                            value: String(a.id),
                            label: a.name,
                            badge: dev.name,
                        });
                    }
                }
                setActuatorOptions(actuators);
            } finally {
                if (!cancelled) setLoadingMeta(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [isOpen, irrigation, farmId]);

    if (!isOpen || !irrigation) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const nextActuatorId = Number(actuatorId);
        if (!actuatorId || !Number.isInteger(nextActuatorId) || nextActuatorId <= 0) {
            setError("Please select an actuator.");
            return;
        }

        setSubmitting(true);
        try {
            await updateFeedIrrigation(irrigation.id, {
                actuatorId: nextActuatorId,
            });
            onIrrigationUpdated();
            onClose();
        } catch (err: unknown) {
            setError(
                err instanceof Error ? err.message : "Failed to update feed irrigation"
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
            aria-labelledby="update-feed-irrigation-title"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all max-h-[90dvh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Droplets size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="update-feed-irrigation-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Update feed irrigation
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                Current: {irrigation.actuator.name} ({irrigation.actuator.deviceName})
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

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Irrigation actuator <span className="text-red-500">*</span>
                        </label>
                        {loadingMeta ? (
                            <div className="w-full rounded-full border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#1A1A1E] px-4 py-2.5 text-xs text-gray-400 flex items-center gap-2">
                                <Loader2 size={13} className="animate-spin" />
                                Loading farm actuators...
                            </div>
                        ) : (
                            <SearchableSelect
                                value={actuatorId}
                                onChange={setActuatorId}
                                options={actuatorOptions}
                                placeholder="Select an actuator"
                                searchPlaceholder="Search actuator..."
                                selectedTitle="Selected Actuator"
                                availableTitle="Farm Actuators"
                                disabled={submitting}
                            />
                        )}
                        <p className="text-[11px] text-gray-400 mt-1.5">
                            Replaces the actuator assigned to this feed irrigation.
                        </p>
                    </div>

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
                            disabled={submitting || !actuatorId}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-6 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-50 transition cursor-pointer shadow-xs"
                        >
                            {submitting && <Loader2 size={13} className="animate-spin" />}
                            <span>{submitting ? "Saving..." : "Save actuator"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
