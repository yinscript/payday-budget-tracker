import { parseDate, startOfDay, toISO } from "@/lib/format";

export const SCHEDULES = [
  { value: "semi_monthly", label: "Every 15th & 30th" },
  { value: "biweekly", label: "Every 2 weeks" },
];

function rangeLabel(start, end) {
  const s = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const e = end.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${s} – ${e}`;
}

/**
 * The pay period that contains `today`.
 * semi_monthly → 1st–15th and 16th–end of month.
 * biweekly → 14-day periods counted forward from an anchor payday.
 */
export function getPeriod(prefs, today = new Date()) {
  const date = startOfDay(today);
  const schedule = prefs?.pay_schedule === "biweekly" ? "biweekly" : "semi_monthly";

  if (schedule === "biweekly") {
    const anchor = startOfDay(parseDate(prefs?.pay_anchor) || date);
    const cycles = Math.floor((date - anchor) / (86400000 * 14));
    const start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + cycles * 14);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 13);
    return {
      start,
      end,
      startISO: toISO(start),
      endISO: toISO(end),
      label: rangeLabel(start, end),
      schedule,
    };
  }

  const y = date.getFullYear();
  const m = date.getMonth();
  const firstHalf = date.getDate() <= 15;
  const start = firstHalf ? new Date(y, m, 1) : new Date(y, m, 16);
  const end = firstHalf ? new Date(y, m, 15) : new Date(y, m + 1, 0);

  return {
    start,
    end,
    startISO: toISO(start),
    endISO: toISO(end),
    label: rangeLabel(start, end),
    schedule,
  };
}

export function isInPeriod(iso, period) {
  if (!iso) return false;
  return iso >= period.startISO && iso <= period.endISO;
}