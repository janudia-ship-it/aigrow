export const SCHEDULE_WEEKDAYS = [
    { value: 1, label: "Mon", full: "Monday" },
    { value: 2, label: "Tue", full: "Tuesday" },
    { value: 3, label: "Wed", full: "Wednesday" },
    { value: 4, label: "Thu", full: "Thursday" },
    { value: 5, label: "Fri", full: "Friday" },
    { value: 6, label: "Sat", full: "Saturday" },
    { value: 0, label: "Sun", full: "Sunday" },
] as const;

function formatTime12h(hour: number, minute: number): string {
    const period = hour >= 12 ? "PM" : "AM";
    const h12 = hour % 12 === 0 ? 12 : hour % 12;
    const minStr = String(minute).padStart(2, "0");
    return `${h12}:${minStr} ${period}`;
}

function joinWithAnd(items: string[]): string {
    if (items.length === 0) return "";
    if (items.length === 1) return items[0];
    if (items.length === 2) return `${items[0]} and ${items[1]}`;
    return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

/**
 * Formats a "M H * * D" cron expression into a human-readable string like:
 * "Every day at 6:00 AM and 11:00 AM" or "Mon, Wed, Fri at 4:00 PM".
 */
export function formatFertigationCronHuman(cron: string): string {
    try {
        const parts = cron.trim().split(/\s+/);
        if (parts.length !== 5) return cron;
        const [minPart, hourPart, , , dayPart] = parts;

        const minute = Number(minPart);
        if (!Number.isInteger(minute) || minute < 0 || minute > 59) return cron;

        const hours = hourPart
            .split(",")
            .map((h) => Number(h))
            .filter((h) => Number.isInteger(h) && h >= 0 && h <= 23)
            .sort((a, b) => a - b);

        if (hours.length === 0) return cron;

        const timesStr = joinWithAnd(hours.map((h) => formatTime12h(h, minute)));

        let daysStr = "Every day";
        if (dayPart !== "*") {
            const dayNums = dayPart
                .split(",")
                .map(Number)
                .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
            if (dayNums.length > 0 && dayNums.length < 7) {
                const dayNames = SCHEDULE_WEEKDAYS.filter((w) =>
                    dayNums.includes(w.value)
                ).map((w) => w.label);
                if (dayNames.length > 0) {
                    daysStr = dayNames.join(", ");
                }
            }
        }

        return `${daysStr} at ${timesStr}`;
    } catch {
        return cron;
    }
}

export function parseFertigationCronParts(cron: string): {
    minute: number;
    hours: number[];
    isEveryDay: boolean;
    weekdays: number[];
} {
    try {
        const parts = cron.trim().split(/\s+/);
        if (parts.length !== 5) {
            return { minute: 0, hours: [8], isEveryDay: true, weekdays: [1, 2, 3, 4, 5] };
        }
        const [minPart, hourPart, , , dayPart] = parts;
        const minute = Math.min(59, Math.max(0, Number(minPart) || 0));
        const hours = hourPart
            .split(",")
            .map(Number)
            .filter((h) => Number.isInteger(h) && h >= 0 && h <= 23);
        const isEveryDay = dayPart === "*";
        const weekdays = isEveryDay
            ? [1, 2, 3, 4, 5]
            : dayPart
                  .split(",")
                  .map(Number)
                  .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);

        return {
            minute,
            hours: hours.length > 0 ? hours : [8],
            isEveryDay,
            weekdays: weekdays.length > 0 ? weekdays : [1, 2, 3, 4, 5],
        };
    } catch {
        return { minute: 0, hours: [8], isEveryDay: true, weekdays: [1, 2, 3, 4, 5] };
    }
}

export function buildFertigationCronExpression(
    minute: number,
    hours: number[],
    isEveryDay: boolean,
    weekdays: number[]
): string {
    const sortedHours = [...hours].sort((a, b) => a - b);
    const sortedDays = [...weekdays].sort((a, b) => a - b);
    const dayStr = isEveryDay ? "*" : sortedDays.join(",");
    return `${minute} ${sortedHours.join(",")} * * ${dayStr}`;
}
