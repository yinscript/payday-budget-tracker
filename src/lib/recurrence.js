import { parseDate, toISO } from "@/lib/format";

export const RECURRENCES = [
  { value: "once", label: "One time" },
  { value: "weekly", label: "Every week" },
  { value: "monthly", label: "Every month" },
  { value: "every_payday", label: "Every payday" },
];

export function recurrenceLabel(value) {
  return RECURRENCES.find((item) => item.value === value)?.label || "One time";
}

export function isRecurring(bill) {
  return Boolean(bill?.recurrence && bill.recurrence !== "once");
}

function addMonths(date, months) {
  const day = date.getDate();
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(day, lastDay));
}

/**
 * The date the next occurrence of a repeating bill falls on.
 * "Every payday" follows the person's pay schedule: the 15th and last day of
 * the month for semi-monthly pay, or 14 days later for biweekly pay.
 */
export function nextDueDate(iso, recurrence, prefs) {
  const date = parseDate(iso);
  if (!date) return null;

  if (recurrence === "weekly") {
    return toISO(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7));
  }

  if (recurrence === "monthly") {
    return toISO(addMonths(date, 1));
  }

  if (recurrence === "every_payday") {
    if (prefs?.pay_schedule === "biweekly") {
      return toISO(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 14));
    }
    const year = date.getFullYear();
    const month = date.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const day = date.getDate();
    if (day < 15) return toISO(new Date(year, month, 15));
    if (day < lastDay) return toISO(new Date(year, month, lastDay));
    return toISO(new Date(year, month + 1, 15));
  }

  return null;
}