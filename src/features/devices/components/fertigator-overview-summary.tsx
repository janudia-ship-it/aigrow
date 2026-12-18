"use client";

import { ArrowRight } from "lucide-react";
import type {
    FeedIrrigation,
    FertigationSchedule,
    FertigatorFeed,
    FertigatorFeedSummary,
    FertigatorProcessTank,
    FertigatorProcessTankSummary,
    FertilizerTank,
    FertilizerTankSummary,
    ServedArea,
} from "../types/device";

interface FertigatorOverviewSummaryProps {
    feeds: (FertigatorFeed | FertigatorFeedSummary)[];
    fertilizerTanks: (FertilizerTank | FertilizerTankSummary)[];
    processTanks: (FertigatorProcessTank | FertigatorProcessTankSummary)[];
    irrigations: FeedIrrigation[];
    schedulesByFeed: Record<number, FertigationSchedule[]>;
    onOpenFertigationTab: () => void;
}

function formatArea(area: ServedArea | null | undefined): string {
    if (!area) return "Whole Farm";
    if (!area.zoneName && !area.blockName) return "Whole Farm";
    if (area.zoneName && area.blockName) return `${area.zoneName} › ${area.blockName}`;
    return area.zoneName || area.blockName || "Whole Farm";
}

export default function FertigatorOverviewSummary({
    feeds,
    fertilizerTanks,
    processTanks,
    irrigations,
    schedulesByFeed,
    onOpenFertigationTab,
}: FertigatorOverviewSummaryProps) {
    const allSchedules = Object.entries(schedulesByFeed).flatMap(([feedIdStr, list]) => {
        const feedId = Number(feedIdStr);
        const feed = feeds.find((f) => f.id === feedId);
        const feedLabel = feed ? formatArea(feed.area) : `Feed #${feedId}`;
        return list.map((s) => ({ ...s, feedLabel }));
    });

    const enabledSchedulesCount = allSchedules.filter((s) => s.isEnabled).length;
    const onlineIrrigationsOnCount = irrigations.filter((i) => i.actuator?.value === 1).length;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Card 1: Feeds & Tanks Summary */}
            <section
                aria-labelledby="overview-feeds-heading"
                className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between space-y-4"
            >
                <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h2
                            id="overview-feeds-heading"
                            className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                        >
                            Feeds &amp; Tanks
                        </h2>
                        <button
                            type="button"
                            onClick={onOpenFertigationTab}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-heading)] hover:underline cursor-pointer"
                        >
                            <span>Manage fertigation</span>
                            <ArrowRight size={12} />
                        </button>
                    </div>

                    {/* Summary Metrics */}
                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Feeds</p>
                            <p className="text-lg font-bold font-mono text-[var(--foreground)] mt-0.5">
                                {feeds.length}
                            </p>
                        </div>
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Process Tanks</p>
                            <p className="text-lg font-bold font-mono text-[var(--foreground)] mt-0.5">
                                {processTanks.length}
                            </p>
                        </div>
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Fertilizer Tanks</p>
                            <p className="text-lg font-bold font-mono text-[var(--foreground)] mt-0.5">
                                {fertilizerTanks.length}
                            </p>
                        </div>
                    </div>

                    {/* Feeds List */}
                    <div className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                        {feeds.length === 0 ? (
                            <p className="text-xs text-[var(--text-hint)] p-4 text-center">
                                No feeds configured yet.
                            </p>
                        ) : (
                            feeds.map((feed) => {
                                const feedTypeLabel =
                                    feed.feedType === "Nft"
                                        ? "NFT tank"
                                        : feed.feedType === "Feed"
                                            ? "Feed tank"
                                            : feed.feedType;
                                const feedScheds = schedulesByFeed[feed.id]?.length ?? 0;
                                const feedIrrs = irrigations.filter((i) => i.feedId === feed.id).length;

                                return (
                                    <div
                                        key={feed.id}
                                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-semibold text-[var(--foreground)] truncate">
                                                {formatArea(feed.area)}
                                            </p>
                                            <p className="text-[11px] text-[var(--text-hint)] mt-0.5">
                                                {feedTypeLabel} · {feedIrrs} irrigation{feedIrrs === 1 ? "" : "s"} · {feedScheds} schedule{feedScheds === 1 ? "" : "s"}
                                            </p>
                                        </div>
                                        <div className="text-right shrink-0 font-mono">
                                            {feed.setLevelLitres !== null && feed.setLevelLitres !== undefined ? (
                                                <span className="font-semibold text-[var(--foreground)]">
                                                    {feed.setLevelLitres} L
                                                </span>
                                            ) : (
                                                <span className="text-[var(--text-hint)]">—</span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </section>

            {/* Card 2: Irrigations & Fertigation Schedules Summary */}
            <section
                aria-labelledby="overview-schedules-heading"
                className="rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 sm:p-5 shadow-[var(--shadow-card)] flex flex-col justify-between space-y-4"
            >
                <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h2
                            id="overview-schedules-heading"
                            className="text-base sm:text-lg font-semibold text-[var(--foreground)]"
                        >
                            Irrigations &amp; Fertigation Schedules
                        </h2>
                        <button
                            type="button"
                            onClick={onOpenFertigationTab}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-heading)] hover:underline cursor-pointer"
                        >
                            <span>View details</span>
                            <ArrowRight size={12} />
                        </button>
                    </div>

                    {/* Summary Metrics */}
                    <div className="grid grid-cols-3 gap-2.5">
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Irrigations</p>
                            <p className="text-lg font-bold font-mono text-[var(--foreground)] mt-0.5">
                                {irrigations.length}
                            </p>
                        </div>
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Active Pumps</p>
                            <p className="text-lg font-bold font-mono text-emerald-600 dark:text-[#00E5A3] mt-0.5">
                                {onlineIrrigationsOnCount}
                            </p>
                        </div>
                        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] p-3">
                            <p className="text-[11px] text-[var(--text-hint)]">Schedules (On)</p>
                            <p className="text-lg font-bold font-mono text-[var(--foreground)] mt-0.5">
                                {enabledSchedulesCount}/{allSchedules.length}
                            </p>
                        </div>
                    </div>

                    {/* Irrigations & Schedules List */}
                    <div className="space-y-3">
                        {/* Irrigations */}
                        <div className="rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
                            <div className="px-3.5 py-2 bg-[var(--surface-muted)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-hint)]">
                                Irrigations
                            </div>
                            {irrigations.length === 0 ? (
                                <p className="text-xs text-[var(--text-hint)] p-3 text-center">
                                    No irrigations linked.
                                </p>
                            ) : (
                                irrigations.slice(0, 4).map((irr) => {
                                    const isOn = irr.actuator?.value === 1;
                                    return (
                                        <div
                                            key={irr.id}
                                            className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                                        >
                                            <div className="min-w-0">
                                                <p className="font-medium text-[var(--foreground)] truncate">
                                                    {irr.actuator?.name || `Irrigation #${irr.id}`}
                                                </p>
                                                <p className="text-[11px] text-[var(--text-hint)] truncate">
                                                    {irr.actuator?.areas?.length
                                                        ? irr.actuator.areas.map((a) => formatArea(a)).join(", ")
                                                        : "Whole Farm"}
                                                </p>
                                            </div>
                                            <span
                                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-mono font-medium shrink-0 ${
                                                    isOn
                                                        ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                                        : "bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)]"
                                                }`}
                                            >
                                                {irr.actuator?.value === null || irr.actuator?.value === undefined
                                                    ? "—"
                                                    : isOn
                                                        ? "ON"
                                                        : "OFF"}
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        {/* Fertigation Schedules */}
                        <div className="rounded-lg border border-[var(--border)] divide-y divide-[var(--border)]">
                            <div className="px-3.5 py-2 bg-[var(--surface-muted)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-hint)]">
                                Fertigation Schedules
                            </div>
                            {allSchedules.length === 0 ? (
                                <p className="text-xs text-[var(--text-hint)] p-3 text-center">
                                    No fertigation schedules configured.
                                </p>
                            ) : (
                                allSchedules.slice(0, 4).map((sched) => (
                                    <div
                                        key={sched.id}
                                        className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium text-[var(--foreground)] truncate">
                                                {sched.name}
                                            </p>
                                            <p className="text-[11px] text-[var(--text-hint)] truncate">
                                                {sched.feedLabel} · <span className="font-mono">{sched.cronExpression}</span>
                                            </p>
                                        </div>
                                        <span
                                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium shrink-0 ${
                                                sched.isEnabled
                                                    ? "bg-[var(--color-badge-active-bg)] text-[var(--color-badge-active-text)] dark:bg-[var(--color-badge-active-bg-dark)] dark:text-[var(--color-badge-active-text-dark)]"
                                                    : "bg-[var(--surface-muted)] border border-[var(--border)] text-[var(--text-hint)]"
                                            }`}
                                        >
                                            {sched.isEnabled ? "Enabled" : "Disabled"}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
}
