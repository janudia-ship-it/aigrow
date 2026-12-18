"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
    MoreVertical,
    Tag,
    MapPin,
    Trash2,
    Settings2,
    Loader2,
    RotateCcw,
    ChevronDown,
} from "lucide-react";
import type { Actuator, ActuatorType, Sensor } from "../types/device";
import { setActuatorMode, setActuatorOverride, deleteActuatorOverride, getActuatorRules } from "../services/device-service";
import { evaluateEnabledActuatorRules } from "../utils/rule-evaluator";
import ActuatorRulesModal from "./actuator-rules-modal";
import ActuatorSchedulesModal from "./actuator-schedules-modal";

function computeExpiresAtIso(minutes: number): string {
    return new Date(Date.now() + minutes * 60 * 1000).toISOString();
}

interface ActuatorCardProps {
    actuator: Actuator;
    actuatorTypeInfo?: ActuatorType | null;
    canManage: boolean;
    isAdmin?: boolean;
    deviceId?: number;
    sensors?: Sensor[];
    onRename: (actuator: Actuator) => void;
    onUpdateActuator?: (actuator: Actuator) => void;
    onUpdateArea?: (actuator: Actuator) => void;
    onDelete?: (actuator: Actuator) => void;
    onModeChanged?: () => void;
}

export default function ActuatorCard({
    actuator,
    actuatorTypeInfo,
    canManage,
    isAdmin = false,
    deviceId,
    sensors,
    onRename,
    onUpdateActuator,
    onUpdateArea,
    onDelete,
    onModeChanged,
}: ActuatorCardProps) {
    const router = useRouter();
    const [menuOpen, setMenuOpen] = useState(false);
    const [overrideOpen, setOverrideOpen] = useState(false);
    const [changingMode, setChangingMode] = useState(false);
    const [clearingOverride, setClearingOverride] = useState(false);
    const [settingOverride, setSettingOverride] = useState(false);
    const [isRulesOpen, setIsRulesOpen] = useState(false);
    const [isSchedulesOpen, setIsSchedulesOpen] = useState(false);
    const [modeError, setModeError] = useState<string | null>(null);
    const [localMode, setLocalMode] = useState<string>(actuator.controlMode);
    const [optimisticValue, setOptimisticValue] = useState<{
        base: number | null;
        value: number | null;
    } | null>(null);
    const localValue =
        optimisticValue && optimisticValue.base === actuator.value
            ? optimisticValue.value
            : actuator.value;
    const setLocalValue = (val: number | null) =>
        setOptimisticValue({ base: actuator.value, value: val });
    const menuRef = useRef<HTMLDivElement>(null);
    const overrideRef = useRef<HTMLDivElement>(null);
    const pendingModeRef = useRef<string | null>(null);

    // Remembers the last manual On/Off choice the user explicitly made.
    // When switching back from Auto/Schedule → Manual, we restore THIS state
    // (not the auto-rule or server state) so manual intent is preserved.
    const [lastManualMode, setLastManualMode] = useState<"On" | "Off">(() => {
        const m = actuator.controlMode?.toLowerCase();
        if (m === "on") return "On";
        if (m === "off") return "Off";
        return "Off"; // default when device starts in Auto/Schedule
    });

    // Inline override panel: what the user has selected to apply
    const [overrideState, setOverrideState] = useState<boolean>(actuator.override?.state ?? true);
    const [overrideDuration, setOverrideDuration] = useState<number | null>(null);

    // The currently APPLIED override state (null = no active override).
    // Maintained separately so Current State can reflect it immediately,
    // independently of server round-trips.
    const serverOverrideState = actuator.override?.state ?? null;
    const [optimisticOverride, setOptimisticOverride] = useState<{
        base: boolean | null;
        value: boolean | null;
    } | null>(null);
    const appliedOverrideState =
        optimisticOverride && optimisticOverride.base === serverOverrideState
            ? optimisticOverride.value
            : serverOverrideState;
    const setAppliedOverrideState = (val: boolean | null) =>
        setOptimisticOverride({ base: serverOverrideState, value: val });

    // The currently APPLIED rule target state when creating/editing a rule
    const [appliedRuleState, setAppliedRuleState] = useState<boolean | null>(null);
    const [nowMs, setNowMs] = useState<number | null>(null);

    useEffect(() => {
        const update = () => setNowMs(Date.now());
        const id = setTimeout(update, 0);
        const interval = setInterval(update, 30_000);
        return () => {
            clearTimeout(id);
            clearInterval(interval);
        };
    }, []);

    const DURATION_PRESETS = [
        { label: "Until Cleared", minutes: null },
        { label: "15m", minutes: 15 },
        { label: "30m", minutes: 30 },
        { label: "1h", minutes: 60 },
        { label: "4h", minutes: 240 },
        { label: "24h", minutes: 1440 },
    ] as const;

    // Sync local state whenever fresh actuator data arrives from the parent.
    useEffect(() => {
        // If a mode change is pending and server hasn't caught up, preserve optimistic localMode
        if (pendingModeRef.current) {
            if (actuator.controlMode?.toLowerCase() === pendingModeRef.current.toLowerCase()) {
                pendingModeRef.current = null;
                setLocalMode(actuator.controlMode);
            }
        } else {
            setLocalMode(actuator.controlMode);
        }
    }, [actuator.controlMode]);

    const normalizedMode = localMode?.toLowerCase() ?? "off";
    const isManualMode = normalizedMode === "on" || normalizedMode === "off";
    const isManualOn = normalizedMode === "on";
    const hasActiveOverride = appliedOverrideState !== null;
    const effectiveAppliedRuleState =
        appliedRuleState !== null && actuator.value === (appliedRuleState ? 1 : 0)
            ? null
            : appliedRuleState;

    // Priority: active rule target state > active override > manual mode > raw sensor value (Auto/Schedule)
    const isOn = effectiveAppliedRuleState !== null
        ? effectiveAppliedRuleState     // rule created/edited — immediately updates current state
        : hasActiveOverride
            ? appliedOverrideState      // override is active — it wins
            : isManualMode
                ? isManualOn            // Manual On/Off — mode IS the state
                : localValue === 1;     // Auto/Schedule — live sensor reading

    const displayName = actuatorTypeInfo?.displayName || actuator.actuatorType;
    const showMenu = isAdmin || canManage;

    const handleGoToHistory = () => {
        if (deviceId) {
            router.push(`/devices/${deviceId}/actuators/${actuator.id}/history`);
        } else {
            router.push(`/actuators/${actuator.id}/history`);
        }
    };

    const handleClearOverride = async () => {
        const prevApplied = appliedOverrideState;
        setClearingOverride(true);
        // Optimistically remove override — restore underlying mode/sensor state
        setAppliedOverrideState(null);
        setAppliedRuleState(null);
        try {
            await deleteActuatorOverride(actuator.id);
            refreshAfterModeChange();
        } catch (err: unknown) {
            // Rollback
            setAppliedOverrideState(prevApplied);
            setModeError(err instanceof Error ? err.message : "Failed to clear override");
        } finally {
            setClearingOverride(false);
        }
    };

    const handleApplyOverride = async () => {
        const prevApplied = appliedOverrideState;
        setSettingOverride(true);
        setModeError(null);
        // Optimistically update Current State immediately
        setAppliedOverrideState(overrideState);
        setAppliedRuleState(null);
        try {
            const expiresAt = overrideDuration !== null
                ? computeExpiresAtIso(overrideDuration)
                : null;
            await setActuatorOverride(actuator.id, { state: overrideState, expiresAt });
            refreshAfterModeChange();
        } catch (err: unknown) {
            // Rollback on failure
            setAppliedOverrideState(prevApplied);
            setModeError(err instanceof Error ? err.message : "Failed to apply override");
        } finally {
            setSettingOverride(false);
        }
    };

    const handleQuickModeChange = async (newMode: "Off" | "On" | "Auto" | "Schedule") => {
        if (newMode.toLowerCase() === localMode?.toLowerCase()) return;
        setModeError(null);

        if (!actuator.isRemoteEnabled) {
            setModeError("Remote control is disabled");
            return;
        }

        const prevMode = localMode;
        const prevValue = localValue;
        const prevAppliedOverride = appliedOverrideState;

        pendingModeRef.current = newMode;
        // Optimistically update mode & current state
        setLocalMode(newMode);
        // Changing mode removes active override per API contract
        setAppliedOverrideState(null);
        setAppliedRuleState(null);

        if (newMode === "On") {
            // Manual On — remember this as the last explicit manual state
            setLastManualMode("On");
            setLocalValue(1);
        } else if (newMode === "Off") {
            // Manual Off — remember this as the last explicit manual state
            setLastManualMode("Off");
            setLocalValue(0);
        } else if (newMode === "Auto") {
            // Under Auto, immediately evaluate enabled rules against live sensor telemetry!
            getActuatorRules(actuator.id)
                .then(async (rules) => {
                    const matchedTarget = await evaluateEnabledActuatorRules(rules, sensors);
                    if (matchedTarget !== null) {
                        setAppliedRuleState(matchedTarget);
                        setLocalValue(matchedTarget ? 1 : 0);
                    } else {
                        // No enabled rules matched conditions — defaults to off (0)
                        setAppliedRuleState(false);
                        setLocalValue(0);
                    }
                })
                .catch(() => {});
        }

        setChangingMode(true);
        try {
            await setActuatorMode(actuator.id, newMode);
            refreshAfterModeChange();
        } catch (err: unknown) {
            pendingModeRef.current = null;
            setLocalMode(prevMode);
            setLocalValue(prevValue);
            setAppliedOverrideState(prevAppliedOverride);
            setModeError(err instanceof Error ? err.message : "Failed to change mode");
        } finally {
            setChangingMode(false);
        }
    };

    const handleRulesChanged = (targetState?: boolean) => {
        if (typeof targetState === "boolean") {
            setAppliedRuleState(targetState);
            setLocalValue(targetState ? 1 : 0);
        }
        onModeChanged?.();
    };

    // ── Auto-refresh after mode changes ───────────────────────────
    // After every mode/override change, schedule delayed follow-ups
    // (300ms, 1.5s, 3.5s) so the backend state has time to settle and commit.
    const refreshTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

    const clearRefreshTimers = useCallback(() => {
        refreshTimersRef.current.forEach(clearTimeout);
        refreshTimersRef.current = [];
    }, []);

    const refreshAfterModeChange = useCallback(() => {
        clearRefreshTimers();
        // Give backend a 300ms window to persist state before the first read
        const t0 = setTimeout(() => onModeChanged?.(), 300);
        const t1 = setTimeout(() => onModeChanged?.(), 1500);
        const t2 = setTimeout(() => onModeChanged?.(), 3500);
        refreshTimersRef.current = [t0, t1, t2];
    }, [onModeChanged, clearRefreshTimers]);

    // Clean up timers on unmount
    useEffect(() => {
        return () => clearRefreshTimers();
    }, [clearRefreshTimers]);

    // Close menus when clicking outside or pressing Escape
    useEffect(() => {
        if (!menuOpen && !overrideOpen) return;
        function handleClickOutside(e: MouseEvent) {
            const target = e.target as Node;
            if (menuOpen && menuRef.current && !menuRef.current.contains(target)) {
                setMenuOpen(false);
            }
            if (overrideOpen && overrideRef.current && !overrideRef.current.contains(target)) {
                setOverrideOpen(false);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") {
                setMenuOpen(false);
                setOverrideOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [menuOpen, overrideOpen]);

    return (
        <>
            <tr className="hover:bg-[var(--surface-muted)]/60 transition-colors align-middle">
                {/* Actuator Name, Type & Metadata */}
                <td className="py-3.5 px-4">
                    <div className="min-w-[160px]">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[var(--foreground)]">
                                {actuator.name}
                            </span>
                            <span className="rounded-md px-2 py-0.5 text-[11px] font-medium bg-[var(--color-badge-role-bg)] text-[var(--color-badge-role-text)] dark:bg-[var(--color-badge-role-bg-dark)] dark:text-[var(--color-badge-role-text-dark)]">
                                {displayName}
                            </span>
                        </div>
                        <p className="text-[11px] font-mono text-[var(--text-hint)] mt-0.5">
                            ID #{actuator.id} · Remote {actuator.isRemoteEnabled ? "On" : "Off"}
                        </p>
                    </div>
                </td>

                {/* Live State */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                    {localValue !== null || effectiveAppliedRuleState !== null || hasActiveOverride ? (
                        <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-mono font-medium ${isOn
                                ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                : "bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)]"
                                }`}
                        >
                            {isOn ? "ON" : "OFF"}
                        </span>
                    ) : (
                        <span className="text-xs text-[var(--text-hint)]">—</span>
                    )}
                </td>

                {/* Control Mode */}
                <td className="py-3.5 px-4">
                    <div className="space-y-1">
                        {canManage ? (
                            <div className="flex items-center gap-2">
                                <div
                                    className="inline-grid grid-cols-3 gap-1 rounded-lg bg-[var(--surface-muted)] p-1 border border-[var(--border)]"
                                    title={
                                        !actuator.isRemoteEnabled
                                            ? "Remote control is disabled"
                                            : "Select control mode"
                                    }
                                >
                                    <button
                                        type="button"
                                        disabled={!actuator.isRemoteEnabled}
                                        onClick={() => {
                                            if (!changingMode && !isManualMode) {
                                                handleQuickModeChange(lastManualMode);
                                            }
                                        }}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isManualMode
                                            ? "bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A]"
                                            : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                            }`}
                                    >
                                        Manual
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!actuator.isRemoteEnabled}
                                        onClick={() => !changingMode && handleQuickModeChange("Auto")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${normalizedMode === "auto"
                                            ? "bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A]"
                                            : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                            }`}
                                    >
                                        Auto
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!actuator.isRemoteEnabled}
                                        onClick={() => !changingMode && handleQuickModeChange("Schedule")}
                                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${normalizedMode === "schedule"
                                            ? "bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A]"
                                            : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                            }`}
                                    >
                                        Schedule
                                    </button>
                                </div>
                                {changingMode && (
                                    <Loader2
                                        size={14}
                                        className="animate-spin text-[var(--text-heading)] shrink-0"
                                    />
                                )}
                            </div>
                        ) : (
                            <span className="inline-block text-xs font-medium text-[var(--foreground)]">
                                {isManualMode ? `Manual (${localMode})` : localMode}
                            </span>
                        )}
                        {(() => {
                            const formatRelative = (dtStr: string): string => {
                                if (nowMs === null) return new Date(dtStr).toLocaleString();
                                const ts = new Date(dtStr).getTime();
                                if (isNaN(ts)) return dtStr;
                                const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
                                if (diffSec < 45) return "just now";
                                if (diffSec < 60) return `${diffSec} seconds ago`;
                                const diffMin = Math.floor(diffSec / 60);
                                if (diffMin === 1) return "1 minute ago";
                                if (diffMin < 60) return `${diffMin} minutes ago`;
                                const diffHr = Math.floor(diffMin / 60);
                                if (diffHr === 1) return "1 hour ago";
                                if (diffHr < 24) return `${diffHr} hours ago`;
                                return new Date(dtStr).toLocaleString();
                            };

                            let statusText: string | null = null;
                            if (normalizedMode === "schedule" && actuator.nextSchedule) {
                                const ns = actuator.nextSchedule;
                                const runDate = new Date(ns.runAt);
                                const isToday = !isNaN(runDate.getTime()) && runDate.toDateString() === new Date().toDateString();
                                const timePart = !isNaN(runDate.getTime())
                                    ? runDate.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })
                                    : ns.runAt;
                                const datePrefix = isToday
                                    ? `Today ${timePart}`
                                    : !isNaN(runDate.getTime())
                                        ? `${runDate.toLocaleDateString([], { month: "short", day: "numeric" })} ${timePart}`
                                        : ns.runAt;
                                const durMin = Math.max(1, Math.round(ns.durationSeconds / 60));
                                statusText = `Next: ${datePrefix} · ${durMin} min · ${ns.name}`;
                            } else if (actuator.modeChangedBy?.name) {
                                statusText = `Set by ${actuator.modeChangedBy.name}${
                                    actuator.modeChangedAt ? ` · ${formatRelative(actuator.modeChangedAt)}` : ""
                                }`;
                            } else if (actuator.modeChangedAt) {
                                statusText = `Updated ${formatRelative(actuator.modeChangedAt)}`;
                            }

                            if (!statusText) return null;
                            return (
                                <p className="text-[11px] text-[var(--text-hint)]">
                                    {statusText}
                                </p>
                            );
                        })()}
                        {modeError && (
                            <p className="text-xs text-red-600 dark:text-red-400">{modeError}</p>
                        )}
                    </div>
                </td>

                {/* Manual On/Off & Override */}
                <td className="py-3.5 px-4 whitespace-nowrap">
                    {canManage && isManualMode ? (
                        <div className="inline-flex items-center gap-2">
                            <div className="inline-flex items-center rounded-lg bg-[var(--surface-muted)] p-0.5 border border-[var(--border)]">
                                <button
                                    type="button"
                                    disabled={!actuator.isRemoteEnabled}
                                    onClick={() => !changingMode && handleQuickModeChange("Off")}
                                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${!isManualOn
                                        ? "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900"
                                        : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                        }`}
                                >
                                    Off
                                </button>
                                <button
                                    type="button"
                                    disabled={!actuator.isRemoteEnabled}
                                    onClick={() => !changingMode && handleQuickModeChange("On")}
                                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${isManualOn
                                        ? "bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A]"
                                        : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                        }`}
                                >
                                    On
                                </button>
                            </div>

                            {actuator.isRemoteEnabled && (
                                <div className="relative" ref={overrideRef}>
                                    <button
                                        type="button"
                                        aria-expanded={overrideOpen}
                                        aria-haspopup="dialog"
                                        onClick={() => {
                                            setMenuOpen(false);
                                            setOverrideOpen((prev) => !prev);
                                        }}
                                        className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors cursor-pointer ${hasActiveOverride
                                            ? "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]"
                                            }`}
                                    >
                                        <span>
                                            {hasActiveOverride
                                                ? `Override: ${appliedOverrideState ? "ON" : "OFF"}`
                                                : "Override"}
                                        </span>
                                        <ChevronDown
                                            size={13}
                                            className={`transition-transform duration-150 ${overrideOpen ? "rotate-180" : ""}`}
                                        />
                                    </button>

                                    {overrideOpen && (
                                        <div
                                            role="dialog"
                                            aria-label="Manual override settings"
                                            className="absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-60 max-w-[calc(100vw-2.5rem)] rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-3.5 shadow-lg z-30 space-y-3 whitespace-normal text-left"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-semibold text-[var(--foreground)]">
                                                    Manual Override
                                                </span>
                                                <div className="inline-flex items-center rounded-md bg-[var(--surface-muted)] border border-[var(--border)] p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => setOverrideState(false)}
                                                        className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${!overrideState
                                                            ? "bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900"
                                                            : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                                            }`}
                                                    >
                                                        Off
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setOverrideState(true)}
                                                        className={`px-2.5 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${overrideState
                                                            ? "bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A]"
                                                            : "text-[var(--text-hint)] hover:text-[var(--foreground)]"
                                                            }`}
                                                    >
                                                        On
                                                    </button>
                                                </div>
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`override-duration-${actuator.id}`}
                                                    className="block text-[11px] font-medium text-[var(--text-hint)] mb-1"
                                                >
                                                    Duration
                                                </label>
                                                <select
                                                    id={`override-duration-${actuator.id}`}
                                                    value={overrideDuration === null ? "" : String(overrideDuration)}
                                                    onChange={(e) =>
                                                        setOverrideDuration(e.target.value === "" ? null : Number(e.target.value))
                                                    }
                                                    className="w-full h-9 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--foreground)] focus:border-[var(--color-primary)] dark:focus:border-[var(--color-accent-mint)] focus:outline-none cursor-pointer"
                                                >
                                                    {DURATION_PRESETS.map((p) => (
                                                        <option key={p.label} value={p.minutes === null ? "" : String(p.minutes)}>
                                                            {p.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await handleApplyOverride();
                                                        setOverrideOpen(false);
                                                    }}
                                                    disabled={settingOverride || clearingOverride}
                                                    className="flex-1 h-8 rounded-lg bg-[var(--color-primary)] dark:bg-[var(--color-accent-mint)] text-white dark:text-[#001A1A] text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50 cursor-pointer"
                                                >
                                                    {settingOverride ? "Applying…" : "Apply"}
                                                </button>
                                                {hasActiveOverride && (
                                                    <button
                                                        type="button"
                                                        onClick={async () => {
                                                            await handleClearOverride();
                                                            setOverrideOpen(false);
                                                        }}
                                                        disabled={clearingOverride || settingOverride}
                                                        className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50 cursor-pointer"
                                                    >
                                                        {clearingOverride ? "…" : "Clear"}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : (
                        <span className="text-xs text-[var(--text-hint)]">—</span>
                    )}
                </td>

                {/* Actions: Rules, Schedule, History & Menu */}
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                            type="button"
                            onClick={() => setIsRulesOpen(true)}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            title="Configure Auto Rules"
                        >
                            Rules
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsSchedulesOpen(true)}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            title="Configure Actuator Schedules"
                        >
                            Schedule
                        </button>
                        <button
                            type="button"
                            onClick={handleGoToHistory}
                            className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                            title="View Actuator History"
                        >
                            History
                        </button>

                        {showMenu && (
                            <div className="relative" ref={menuRef}>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setOverrideOpen(false);
                                        setMenuOpen((prev) => !prev);
                                    }}
                                    aria-label={`Options for ${actuator.name}`}
                                    aria-expanded={menuOpen}
                                    aria-haspopup="menu"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] cursor-pointer transition-colors"
                                >
                                    <MoreVertical size={15} />
                                </button>

                                {menuOpen && (
                                    <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute right-0 top-full mt-1 w-52 rounded-xl bg-white dark:bg-[#1C1C1E] border border-gray-200 dark:border-gray-800 shadow-xl py-1.5 z-30 text-left"
                                    >
                                        {isAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMenuOpen(false);
                                                    onUpdateActuator?.(actuator);
                                                }}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                            >
                                                <Settings2 size={12} />
                                                <span>Update Actuator</span>
                                            </button>
                                        )}

                                        {hasActiveOverride && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMenuOpen(false);
                                                    handleClearOverride();
                                                }}
                                                disabled={clearingOverride}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition text-left cursor-pointer disabled:opacity-50"
                                            >
                                                <RotateCcw size={12} />
                                                <span>Clear Override</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setMenuOpen(false);
                                                onRename(actuator);
                                            }}
                                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                        >
                                            <Tag size={12} />
                                            <span>Rename Actuator</span>
                                        </button>

                                        {isAdmin && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setMenuOpen(false);
                                                    onUpdateArea?.(actuator);
                                                }}
                                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-[#E8F2EF] dark:hover:bg-[#102A27] hover:text-[#004C4B] dark:hover:text-[#00E5A3] transition text-left cursor-pointer"
                                            >
                                                <MapPin size={12} />
                                                <span>Update Actuator Areas</span>
                                            </button>
                                        )}

                                        {isAdmin && (
                                            <>
                                                <div className="my-1 border-t border-gray-100 dark:border-gray-800" />
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setMenuOpen(false);
                                                        onDelete?.(actuator);
                                                    }}
                                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-left cursor-pointer"
                                                >
                                                    <Trash2 size={12} />
                                                    <span>Delete Actuator</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </td>
            </tr>

            {typeof document !== "undefined" &&
                createPortal(
                    <>
                        <ActuatorRulesModal
                            actuator={actuator}
                            isOpen={isRulesOpen}
                            canManage={canManage}
                            sensorsList={sensors}
                            onClose={() => setIsRulesOpen(false)}
                            onRulesChanged={handleRulesChanged}
                        />
                        <ActuatorSchedulesModal
                            actuator={actuator}
                            isOpen={isSchedulesOpen}
                            canManage={canManage}
                            onClose={() => setIsSchedulesOpen(false)}
                            onSchedulesChanged={onModeChanged}
                        />
                    </>,
                    document.body
                )}
        </>
    );
}
