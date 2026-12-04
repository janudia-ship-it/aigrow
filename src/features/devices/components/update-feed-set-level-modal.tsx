"use client";

import { useState, useEffect } from "react";
import { X, AlertCircle, Loader2, Gauge } from "lucide-react";
import { updateFeedSetLevel } from "../services/device-service";
import type { FertigatorFeed, FertigatorFeedSummary } from "../types/device";

interface UpdateFeedSetLevelModalProps {
    feed: (FertigatorFeedSummary | FertigatorFeed) | null;
    feedLabel: string;
    isOpen: boolean;
    onClose: () => void;
    onUpdated: () => void;
}

export default function UpdateFeedSetLevelModal({
    feed,
    feedLabel,
    isOpen,
    onClose,
    onUpdated,
}: UpdateFeedSetLevelModalProps) {
    const [setLevelLitres, setSetLevelLitres] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const drainLevel =
        feed && "drainLevelLitres" in feed && feed.drainLevelLitres !== null
            ? feed.drainLevelLitres
            : 0;
    const capacityLitres = feed?.capacityLitres ?? null;

    useEffect(() => {
        if (!isOpen || !feed) return;
        setError(null);
        setSetLevelLitres(
            feed.setLevelLitres !== null ? String(feed.setLevelLitres) : ""
        );
    }, [isOpen, feed]);

    if (!isOpen || !feed) return null;

    const inputClass =
        "w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition";

    const submitValue = async (value: number | null) => {
        setError(null);
        setSubmitting(true);
        try {
            await updateFeedSetLevel(feed.id, { setLevelLitres: value });
            onUpdated();
            onClose();
        } catch (err: unknown) {
            setError(
                err instanceof Error ? err.message : "Failed to update feed set level"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        const trimmed = setLevelLitres.trim();
        if (trimmed === "") {
            await submitValue(null);
            return;
        }

        const parsed = Number(trimmed);
        if (!Number.isInteger(parsed) || parsed <= 0 || parsed > 99999999) {
            setError("Set level must be a whole number between 1 and 99,999,999 litres.");
            return;
        }
        if (capacityLitres !== null && (parsed <= drainLevel || parsed > capacityLitres)) {
            setError(
                `Set level must be above ${drainLevel.toLocaleString()} L and at most ${capacityLitres.toLocaleString()} L.`
            );
            return;
        }

        await submitValue(parsed);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="update-set-level-title"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#E8F2EF] dark:bg-[#102A27] text-[#004C4B] dark:text-[#00E5A3] shrink-0">
                            <Gauge size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="update-set-level-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Change set level
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                {feedLabel} ({feed.feedType === "Nft" ? "NFT tank" : "Feed tank"})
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
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                        Set the default fill level (in litres) for manual runs started from the app or fertigator display. Leave blank to clear.
                    </p>

                    {error && (
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 p-3 flex items-start gap-2 text-xs text-red-600 dark:text-red-400">
                            <AlertCircle size={15} className="shrink-0 mt-0.5" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div>
                        <label
                            htmlFor="feed-set-level-input"
                            className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
                        >
                            Set Level (Litres)
                        </label>
                        <input
                            id="feed-set-level-input"
                            type="number"
                            step="1"
                            min={drainLevel + 1}
                            max={capacityLitres ?? 99999999}
                            value={setLevelLitres}
                            onChange={(e) => setSetLevelLitres(e.target.value)}
                            disabled={submitting}
                            placeholder={
                                capacityLitres !== null
                                    ? `${drainLevel + 1} – ${capacityLitres}`
                                    : "Enter litres or leave blank to clear"
                            }
                            className={inputClass}
                        />
                        {capacityLitres !== null && (
                            <p className="mt-1.5 text-[11px] text-gray-400">
                                Valid range: {(drainLevel + 1).toLocaleString()} –{" "}
                                {capacityLitres.toLocaleString()} L
                            </p>
                        )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto rounded-full border border-gray-300 dark:border-gray-700 px-5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        {feed.setLevelLitres !== null && (
                            <button
                                type="button"
                                onClick={() => submitValue(null)}
                                disabled={submitting}
                                className="w-full sm:w-auto rounded-full border border-amber-300 dark:border-amber-800 px-4 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 disabled:opacity-60 transition cursor-pointer"
                            >
                                Clear
                            </button>
                        )}
                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-5 py-2 text-xs font-semibold text-white dark:text-[#001A1A] hover:bg-[#003736] dark:hover:bg-[#00CFA3] disabled:opacity-60 transition cursor-pointer"
                        >
                            {submitting && <Loader2 size={14} className="animate-spin" />}
                            <span>{submitting ? "Saving..." : "Save set level"}</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
