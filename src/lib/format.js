export const CURRENCIES = [
  { code: "PHP", label: "Philippine peso (₱)" },
  { code: "USD", label: "US dollar ($)" },
  { code: "EUR", label: "Euro (€)" },
  { code: "GBP", label: "British pound (£)" },
  { code: "AUD", label: "Australian dollar (A$)" },
  { code: "CAD", label: "Canadian dollar (C$)" },
  { code: "SGD", label: "Singapore dollar (S$)" },
  { code: "AED", label: "UAE dirham (AED)" },
  { code: "JPY", label: "Japanese yen (¥)" },
];

export function formatMoney(amount, currency = "PHP") {
  const value = Number(amount) || 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return value.toFixed(2);
  }
}

// Dates are stored as plain "YYYY-MM-DD" strings and parsed as local dates,
// so a bill never shifts a day because of a timezone.
export function parseDate(iso) {
  if (!iso || typeof iso !== "string") return null;
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function startOfDay(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function formatDate(iso, options = {}) {
  const d = parseDate(iso);
  if (!d) return "No date";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...options });
}

export function daysUntil(iso) {
  const d = parseDate(iso);
  if (!d) return null;
  return Math.round((d - startOfDay(new Date())) / 86400000);
}

export function dueLabel(iso) {
  const days = daysUntil(iso);
  if (days === null) return "No due date";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days === -1) return "1 day overdue";
  if (days < 0) return `${Math.abs(days)} days overdue`;
  if (days <= 7) return `Due in ${days} days`;
  return `Due ${formatDate(iso)}`;
}