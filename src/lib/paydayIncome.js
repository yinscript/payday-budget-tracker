import { base44 } from "@/api/base44Client";

// Each pay period can carry its own amount; without one, the default salary applies.
export function incomeRecordFor(incomes, periodStartISO) {
  return (incomes || []).find((item) => item.period_start === periodStartISO) || null;
}

export function incomeForPeriod(incomes, prefs, periodStartISO) {
  const record = incomeRecordFor(incomes, periodStartISO);
  if (record) return Number(record.amount) || 0;
  return Number(prefs?.salary) || 0;
}

export async function savePaydayIncome({ record, periodStartISO, amount, householdId }) {
  const value = Math.max(0, Number(amount) || 0);
  if (record?.id) {
    return base44.entities.PaydayIncome.update(record.id, { amount: value });
  }
  return base44.entities.PaydayIncome.create({
    period_start: periodStartISO,
    amount: value,
    household_id: householdId || "",
  });
}