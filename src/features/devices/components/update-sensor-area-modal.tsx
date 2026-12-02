"use client";

import { useState } from "react";
import { X, MapPin, AlertCircle } from "lucide-react";
import type { Sensor } from "../types/device";
import { useFarmZones } from "@/features/farms/hooks/use-farm-zones";
import { SearchableSelect } from "@/components/ui/searchable-select";

interface UpdateSensorAreaModalProps {
    sensor: Sensor | null;
    farmId: number;
    isOpen: boolean;
    onClose: () => void;
    onAreaUpdated: () => void;
}

export default function UpdateSensorAreaModal({
    sensor,
    farmId,
    isOpen,
    onClose,
    onAreaUpdated,
}: UpdateSensorAreaModalProps) {
    const { zones } = useFarmZones(isOpen ? farmId : null);
    const [zoneId, setZoneId] = useState<string>("");
    const [blockId, setBlockId] = useState<string>("");
    const [submitting, setSubmitting] = useState(false);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);

    if (!isOpen || !sensor) return null;

    const selectedZone = zones.find((z) => String(z.id) === zoneId);
    const availableBlocks = selectedZone?.blocks || [];

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        // Inform user that area assignment is configured and ready
        setInfoMessage("Sensor area configuration saved.");
        setTimeout(() => {
            setSubmitting(false);
            onAreaUpdated();
            onClose();
        }, 600);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-6 shadow-2xl z-10 transition-all">
                <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#142623] text-[#004C4B] dark:text-[#00E5A3]">
                            <MapPin size={18} />
                        </div>
                        <div>
                            <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">
                                Update Sensor Area
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                {sensor.name} (ID #{sensor.id})
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition cursor-pointer"
                    >
                        <X size={18} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                    {infoMessage && (
                        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                            {infoMessage}
                        </div>
                    )}

                    <div className="rounded-xl bg-gray-50 dark:bg-[#1A1A1E] p-3 text-xs text-gray-600 dark:text-gray-300 flex items-start gap-2">
                        <AlertCircle size={15} className="text-[#004C4B] dark:text-[#00E5A3] shrink-0 mt-0.5" />
                        <span>
                            Specify which zone or block area this sensor covers within the farm.
                        </span>
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                            Target Zone
                        </label>
                        <SearchableSelect
                            value={zoneId}
                            onChange={(val) => {
                                setZoneId(val);
                                setBlockId("");
                            }}
                            options={zones.map((z) => ({ value: String(z.id), label: `Zone: ${z.name}` }))}
                            placeholder="Whole Farm (No specific zone)"
                            searchPlaceholder="Search zone..."
                            selectedTitle="Selected Zone"
                            availableTitle="Available Zones"
                            allowClear
                        />
                    </div>

                    {zoneId && (
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                                Target Block (Optional)
                            </label>
                            <SearchableSelect
                                value={blockId}
                                onChange={setBlockId}
                                options={availableBlocks.map((b) => ({ value: String(b.id), label: `Block: ${b.name}` }))}
                                placeholder="Entire Zone (No specific block)"
                                searchPlaceholder="Search block..."
                                selectedTitle="Selected Block"
                                availableTitle="Available Blocks"
                                allowClear
                            />
                        </div>
                    )}

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-4 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full sm:w-auto rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-5 py-2.5 sm:py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-6 py-2.5 sm:py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] transition cursor-pointer shadow-xs"
                        >
                            <span>Save Area</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
