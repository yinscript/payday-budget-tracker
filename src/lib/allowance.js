import { parseDate, startOfDay } from "@/lib/format";
import { getPeriod } from "@/lib/payCycle";
import { remainingOf } from "@/lib/payments";

/**
 * What is left to live on until the current pay period ends, and what that
 * works out to per day. Unpaid bills due on or before payday (including ones
 * already overdue) come out of this payday's income first.
 */
export function getAllowance(prefs, bills, income, today = new Date()) {
  const period = getPeriod(prefs, today);
  const payday = parseDate(period.endISO);
  const daysLeft = Math.max(1, Math.round((payday - startOfDay(today)) / 86400000) + 1);

  const open = bills.filter((b) => b.status !== "paid" && b.due_date && b.due_date <= period.endISO);
  const due = open.reduce((total, b) => total + remainingOf(b), 0);
  const salary = income != null ? Number(income) || 0 : Number(prefs?.salary) || 0;
  const left = salary - due;

  return {
    period,
    paydayISO: period.endISO,
    daysLeft,
    due,
    salary,
    left,
    perDay: salary > 0 ? Math.max(left, 0) / daysLeft : 0,
    billsCount: open.length,
    shortfall: salary > 0 && left < 0,
  };
}