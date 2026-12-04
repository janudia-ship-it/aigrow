"use client";

import { useState, useEffect } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { deleteFeed } from "../services/device-service";
import type { FertigatorFeedSummary } from "../types/device";

interface DeleteFeedModalProps {
    feed: FertigatorFeedSummary | null;
    feedLabel: string;
    isOpen: boolean;
    onClose: () => void;
    onFeedDeleted: () => void;
}

export default function DeleteFeedModal({
    feed,
    feedLabel,
    isOpen,
    onClose,
    onFeedDeleted,
}: DeleteFeedModalProps) {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setError(null);
        }
    }, [isOpen, feed?.id]);

    if (!isOpen || !feed) return null;

    const handleDelete = async () => {
        setError(null);
        setSubmitting(true);
        try {
            await deleteFeed(feed.id);
            onFeedDeleted();
            onClose();
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to delete feed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-feed-title"
        >
            <div
                className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md rounded-2xl bg-white dark:bg-[#121214] border border-gray-200 dark:border-gray-800 p-4 sm:p-6 shadow-2xl z-10 transition-all">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 shrink-0">
                            <AlertTriangle size={18} />
                        </div>
                        <div className="min-w-0">
                            <h3
                                id="delete-feed-title"
                                className="text-base font-bold text-gray-900 dark:text-gray-100 truncate"
                            >
                                Delete feed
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

                <div className="mt-4 space-y-4">
                    {error && (
                        <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 p-3 text-xs text-red-600 dark:text-red-400">
                            {error}
                        </div>
                    )}

                    <p className="text-sm text-gray-600 dark:text-gray-300">
                        Are you sure you want to delete this{" "}
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {feed.feedType}
                        </span>{" "}
                        feed for{" "}
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                            {feedLabel}
                        </span>
                        ? Its fertigation schedules and irrigations will be deleted with it, while actuators and their served areas stay intact.
                    </p>

                    <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="w-full sm:w-auto rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-5 py-2.5 sm:py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={submitting}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-red-600 hover:bg-red-700 px-6 py-2.5 sm:py-2 text-xs font-semibold text-white disabled:opacity-50 transition cursor-pointer shadow-xs"
                        >
                            {submitting && <Loader2 size={13} className="animate-spin" />}
                            <span>{submitting ? "Deleting..." : "Delete feed"}</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
