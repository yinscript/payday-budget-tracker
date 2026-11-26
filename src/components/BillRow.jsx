import { Link } from "@tanstack/react-router";
import { Check, Repeat } from "lucide-react";
import { formatMoney, formatDate, dueLabel, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { isRecurring } from "@/lib/recurrence";

/** One compact line in a grouped bill list. */
export function BillRow({ bill, category, currency, onTogglePaid, selectable = false, selected = false, onToggleSelect }) {
  const paid = bill.status === "paid";
  const days = daysUntil(bill.due_date);
  const overdue = !paid && days !== null && days < 0;
  const recurring = isRecurring(bill);
  const palette = paletteOf(category?.color);

  const body = (
    <>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[14px] font-medium leading-tight ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
          {bill.title}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: palette.hex }} />
          <span className="truncate">{bill.category || "Uncategorised"}</span>
          <span className="opacity-40">·</span>
          <span className={`truncate ${overdue ? "text-destructive" : ""}`}>
            {paid
              ? `Paid ${formatDate(bill.paid_date) !== "No date" ? formatDate(bill.paid_date) : ""}`.trim()
              : dueLabel(bill.due_date)}
          </span>
          {recurring ? <Repeat className="h-3 w-3 shrink-0 opacity-70" strokeWidth={2.2} /> : null}
        </div>
      </div>
      <p className={`shrink-0 text-[14px] font-medium tnum ${paid ? "text-muted-foreground" : "text-foreground"}`}>
        {formatMoney(bill.amount, currency)}
      </p>
    </>
  );

  if (selectable) {
    return (
      <li className={selected ? "bg-primary/[0.04]" : undefined}>
        <button
          type="button"
          onClick={() => onToggleSelect?.(bill)}
          aria-pressed={selected}
          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/40"
        >
          <span
            className={`grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full border transition-colors ${
              selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
            }`}
          >
            <Check className={`h-3 w-3 transition-opacity ${selected ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
          </span>
          {body}
        </button>
      </li>
    );
  }

  return (
    <li className="relative">
      <Link
        to="/bills/$billId"
        params={{ billId: bill.id }}
        className="absolute inset-0 z-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        aria-label={`Open ${bill.title}`}
      />
      <div className="pointer-events-none relative z-[1] flex items-center gap-2.5 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => onTogglePaid?.(bill)}
          aria-label={paid ? `Mark ${bill.title} as unpaid` : `Mark ${bill.title} as paid`}
          className={`pointer-events-auto grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition-all ${
            paid ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary/60"
          }`}
        >
          <Check className={`h-3 w-3 transition-opacity ${paid ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
        </button>
        {body}
      </div>
    </li>
  );
}