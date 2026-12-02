"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { Search, ChevronDown, X } from "lucide-react";

export interface SearchableSelectOption {
    value: string;
    label: string;
    badge?: string | null;
}

interface SearchableSelectProps {
    value: string;
    onChange: (value: string) => void;
    options: SearchableSelectOption[];
    placeholder?: string;
    searchPlaceholder?: string;
    selectedTitle?: string;
    availableTitle?: string;
    disabled?: boolean;
    allowClear?: boolean;
    id?: string;
    className?: string;
}

export function SearchableSelect({
    value,
    onChange,
    options,
    placeholder = "Select an option...",
    searchPlaceholder = "Search...",
    selectedTitle = "Selected",
    availableTitle = "Available Options",
    disabled = false,
    allowClear = false,
    id,
    className = "",
}: SearchableSelectProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [pendingValue, setPendingValue] = useState<string>(value);

    const searchInputRef = useRef<HTMLInputElement>(null);

    const selectedOption = useMemo(
        () => options.find((opt) => opt.value === value) || null,
        [options, value]
    );

    const pendingOption = useMemo(
        () => options.find((opt) => opt.value === pendingValue) || null,
        [options, pendingValue]
    );

    const filteredAvailableOptions = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return options.filter((opt) => {
            if (opt.value === pendingValue) return false;
            if (!q) return true;
            return (
                opt.label.toLowerCase().includes(q) ||
                opt.value.toLowerCase().includes(q) ||
                (opt.badge && opt.badge.toLowerCase().includes(q))
            );
        });
    }, [options, searchQuery, pendingValue]);

    useEffect(() => {
        if (!isOpen) return;
        setPendingValue(value);
        const timer = setTimeout(() => searchInputRef.current?.focus(), 0);

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsOpen(false);
            }
        };
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            clearTimeout(timer);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isOpen, value]);

    const handleClose = () => {
        setIsOpen(false);
        setSearchQuery("");
    };

    const handleSave = () => {
        if (pendingValue || allowClear) {
            onChange(pendingValue);
        }
        handleClose();
    };

    const canSave = allowClear || pendingValue !== "";

    return (
        <>
            {/* Pill Trigger Button */}
            <button
                id={id}
                type="button"
                disabled={disabled}
                onClick={() => setIsOpen(true)}
                aria-expanded={isOpen}
                aria-haspopup="dialog"
                className={`w-full flex items-center justify-between gap-2 rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-[#1A1A1E] px-4 py-2.5 text-sm text-left text-gray-900 dark:text-gray-100 hover:border-[#004C4B]/60 dark:hover:border-[#00E5A3]/60 focus:border-[#004C4B] focus:ring-2 focus:ring-[#00E5A3]/35 dark:focus:border-[#00E5A3] dark:focus:ring-[#00E5A3]/25 focus:outline-none transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <Search size={15} className="text-gray-400 shrink-0" />
                    <span className={`truncate ${selectedOption ? "text-gray-900 dark:text-gray-100" : "text-gray-400"}`}>
                        {selectedOption
                            ? `${selectedOption.label}${selectedOption.badge ? ` (${selectedOption.badge})` : ""}`
                            : placeholder}
                    </span>
                </span>
                <ChevronDown size={16} className="shrink-0 text-gray-400" />
            </button>

            {/* Interactive Floating Picker Card */}
            {isOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/30 backdrop-blur-[1px]"
                    onClick={handleClose}
                    role="dialog"
                    aria-modal="true"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md max-h-[85dvh] flex flex-col rounded-2xl bg-white dark:bg-[#18181B] border border-gray-200 dark:border-gray-800 p-3.5 sm:p-4 shadow-2xl space-y-3.5"
                    >
                        {/* Top Pill Search Input */}
                        <div className="relative flex items-center shrink-0">
                            <Search size={15} className="absolute left-3.5 text-gray-500 dark:text-gray-400 pointer-events-none" />
                            <input
                                ref={searchInputRef}
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder={searchPlaceholder}
                                className="w-full rounded-full border-2 border-[#004C4B] dark:border-[#00E5A3] bg-white dark:bg-[#121214] pl-9 pr-8 py-2 text-xs sm:text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Clear search"
                                    className="absolute right-3 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
                                >
                                    <X size={14} />
                                </button>
                            )}
                        </div>

                        {/* Selected Section */}
                        {pendingOption && (
                            <div className="space-y-1.5 shrink-0">
                                <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 px-1">
                                    {selectedTitle}
                                </p>
                                <div className="flex items-center justify-between gap-2 rounded-full bg-gray-100/80 dark:bg-[#222228] px-3.5 py-2">
                                    <span className="flex items-center gap-2 min-w-0 text-xs text-gray-700 dark:text-gray-200">
                                        <Search size={13} className="text-gray-400 shrink-0" />
                                        <span className="truncate font-medium">
                                            {pendingOption.label}
                                            {pendingOption.badge && (
                                                <span className="ml-1 text-gray-400 font-normal">
                                                    ({pendingOption.badge})
                                                </span>
                                            )}
                                        </span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setPendingValue("")}
                                        className="shrink-0 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18181B] px-3 py-0.5 text-[11px] font-medium text-gray-600 dark:text-gray-300 hover:border-red-300 hover:text-red-600 dark:hover:text-red-400 transition cursor-pointer"
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Available Options Section */}
                        <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
                            <p className="text-[11px] font-semibold text-gray-600 dark:text-gray-400 px-1 shrink-0">
                                {availableTitle}
                            </p>
                            <div className="flex-1 min-h-0 max-h-56 overflow-y-auto space-y-1.5 pr-0.5">
                                {filteredAvailableOptions.length === 0 ? (
                                    <p className="py-6 text-center text-xs text-gray-400">
                                        {searchQuery
                                            ? `No results match "${searchQuery}"`
                                            : "No additional options available."}
                                    </p>
                                ) : (
                                    filteredAvailableOptions.map((opt) => (
                                        <div
                                            key={opt.value}
                                            className="flex items-center justify-between gap-2 rounded-full bg-gray-50 dark:bg-[#222228]/70 hover:bg-gray-100 dark:hover:bg-[#222228] px-3.5 py-2 transition"
                                        >
                                            <span className="flex items-center gap-2 min-w-0 text-xs text-gray-700 dark:text-gray-200">
                                                <Search size={13} className="text-gray-400 shrink-0" />
                                                <span className="truncate">
                                                    {opt.label}
                                                    {opt.badge && (
                                                        <span className="ml-1 text-gray-400">
                                                            ({opt.badge})
                                                        </span>
                                                    )}
                                                </span>
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setPendingValue(opt.value)}
                                                className="shrink-0 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18181B] px-3.5 py-0.5 text-[11px] font-medium text-gray-700 dark:text-gray-200 hover:border-[#004C4B] dark:hover:border-[#00E5A3] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition cursor-pointer"
                                            >
                                                Add
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Footer Actions: Cancel / Save */}
                        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800 shrink-0">
                            <button
                                type="button"
                                onClick={handleClose}
                                className="w-full sm:w-auto rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#18181B] px-4 py-2 sm:py-1.5 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!canSave}
                                onClick={handleSave}
                                className="w-full sm:w-auto rounded-full bg-[#004C4B] dark:bg-[#00E5A3] px-5 py-2 sm:py-1.5 text-xs font-semibold text-white dark:text-[#001A1A] hover:opacity-90 disabled:opacity-50 transition cursor-pointer"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
