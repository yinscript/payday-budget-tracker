import { daysUntil } from "@/lib/format";
import { remainingOf } from "@/lib/payments";

const sum = (items) => items.reduce((total, bill) => total + remainingOf(bill), 0);

export const GROUP_MODES = [
  { value: "date", label: "By date" },
  { value: "category", label: "By category" },
];

/**
 * Splits unpaid bills into compact groups: by due-date urgency or by category,
 * each with its own subtotal.
 */
export function groupBills(bills, mode, categories = []) {
  const buckets = new Map();
  const push = (key, bill) => {
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(bill);
  };

  if (mode === "category") {
    for (const bill of bills) push(bill.category || "Uncategorised", bill);
    const known = categories.map((cat) => cat.name).filter((name) => buckets.has(name));
    const extra = [...buckets.keys()].filter((name) => !known.includes(name));
    return [...known, ...extra].map((name) => ({
      key: `cat-${name}`,
      label: name,
      items: buckets.get(name),
      total: sum(buckets.get(name)),
    }));
  }

  for (const bill of bills) {
    const days = daysUntil(bill.due_date);
    const key = days === null ? "nodate" : days < 0 ? "overdue" : days <= 7 ? "week" : "later";
    push(key, bill);
  }

  return [
    { key: "overdue", label: "Overdue" },
    { key: "week", label: "Next 7 days" },
    { key: "later", label: "Later" },
    { key: "nodate", label: "No date" },
  ]
    .filter((group) => buckets.has(group.key))
    .map((group) => ({ ...group, items: buckets.get(group.key), total: sum(buckets.get(group.key)) }));
}

export const WHEN_FILTERS = [
  { value: "any", label: "Any date" },
  { value: "overdue", label: "Overdue" },
  { value: "week", label: "Next 7 days" },
  { value: "later", label: "Later" },
];

export function matchesWhen(bill, when) {
  if (when === "any") return true;
  const days = daysUntil(bill.due_date);
  if (when === "overdue") return days !== null && days < 0;
  if (when === "week") return days !== null && days >= 0 && days <= 7;
  if (when === "later") return days === null || days > 7;
  return true;
}