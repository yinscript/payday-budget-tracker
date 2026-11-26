/**
 * Partial payments: how much of a bill is already settled, what is left, and
 * the status that follows from it. Every screen reads these instead of the raw
 * amount so a half-paid bill shows its remaining balance everywhere.
 */

const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

export function paidOf(bill) {
  const stored = Number(bill?.paid_amount) || 0;
  if (stored > 0) return stored;
  // Bills settled before partial payments existed have no paid amount stored.
  return bill?.status === "paid" ? Number(bill?.amount) || 0 : 0;
}

export function remainingOf(bill) {
  const amount = Number(bill?.amount) || 0;
  return Math.max(0, round2(amount - paidOf(bill)));
}

export function paymentState(bill) {
  if (!bill) return "unpaid";
  if (bill.status === "paid") return "paid";
  if (remainingOf(bill) <= 0) return paidOf(bill) > 0 ? "paid" : "unpaid";
  return paidOf(bill) > 0 ? "partial" : "unpaid";
}

export function progressOf(bill) {
  const amount = Number(bill?.amount) || 0;
  if (amount <= 0) return 0;
  return Math.min(100, Math.round((paidOf(bill) / amount) * 100));
}

export function paymentsOf(bill) {
  return Array.isArray(bill?.payments) ? bill.payments : [];
}

/** Copies of the bills with `amount` set to what is still owed, for breakdowns. */
export function withRemaining(bills) {
  return bills.map((bill) => ({ ...bill, amount: remainingOf(bill) }));
}