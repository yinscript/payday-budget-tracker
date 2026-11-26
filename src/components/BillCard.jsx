import { Link } from "@tanstack/react-router";
import { Check, Repeat } from "lucide-react";
import { formatMoney, formatDate, dueLabel, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { isRecurring } from "@/lib/recurrence";

export function BillCard({ bill, category, currency, onTogglePaid, selectable = false, selected = false, onToggleSelect }) {
  const paid = bill.status === "paid";
  const palette = paletteOf(category?.color);
  const days = daysUntil(bill.due_date);
  const overdue = !paid && days !== null && days < 0;
  const recurring = isRecurring(bill);

  const info = (
    <div className="min-w-0 flex-1">
      <p className={`truncate text-[15px] font-medium ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
        {bill.title}
      </p>
      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: palette.hex }} />
        <span className="truncate">{bill.category || "Uncategorised"}</span>
        <span className="opacity-40">·</span>
        <span className={`truncate ${overdue ? "text-destructive" : ""}`}>
          {paid ? `Paid ${formatDate(bill.paid_date) !== "No date" ? formatDate(bill.paid_date) : ""}`.trim() : dueLabel(bill.due_date)}
        </span>
        {recurring ? <Repeat className="h-3 w-3 shrink-0 opacity-70" strokeWidth={2.2} /> : null}
      </div>
    </div>
  );

  const amount = (
    <div className="shrink-0 text-right">
      <p className={`text-[15px] font-medium tnum ${paid ? "text-muted-foreground" : "text-foreground"}`}>
        {formatMoney(bill.amount, currency)}
      </p>
      {bill.receipt_uri ? (
        <p className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">Receipt</p>
      ) : null}
    </div>
  );

  if (selectable) {
    return (
      <li
        className={`overflow-hidden rounded-[18px] border transition-colors ${
          selected ? "border-primary/40 bg-primary/[0.04]" : "border-border/70 bg-card"
        }`}
      >
        <button
          type="button"
          onClick={() => onToggleSelect?.(bill)}
          aria-pressed={selected}
          className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left"
        >
          <span
            className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition-colors ${
              selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
            }`}
          >
            <Check className={`h-3 w-3 transition-opacity ${selected ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
          </span>
          {info}
          {amount}
        </button>
      </li>
    );
  }

  return (
    <li className="relative overflow-hidden rounded-[18px] border border-border/70 bg-card transition-colors hover:border-border">
      <Link
        to="/bills/$billId"
        params={{ billId: bill.id }}
        className="absolute inset-0 z-0 rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Open ${bill.title}`}
      />
      <div className="pointer-events-none relative z-[1] flex items-center gap-3 px-3.5 py-3.5">
        <button
          type="button"
          onClick={() => onTogglePaid?.(bill)}
          aria-label={paid ? `Mark ${bill.title} as unpaid` : `Mark ${bill.title} as paid`}
          className={`pointer-events-auto grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full border transition-all ${
            paid
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background hover:border-primary/60"
          }`}
        >
          <Check className={`h-3.5 w-3.5 transition-opacity ${paid ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
        </button>

        {info}
        {amount}
      </div>
    </li>
  );
}