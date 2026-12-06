import { Link } from "@tanstack/react-router";
import { Check, Copy, Repeat } from "lucide-react";
import { formatMoney, formatDate, dueLabel, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { isRecurring } from "@/lib/recurrence";
import { paidOf, remainingOf, paymentState, progressOf } from "@/lib/payments";

/** One compact line in a grouped bill list. */
export function BillRow({
  bill,
  category,
  currency,
  onTogglePaid,
  onDuplicate,
  selectable = false,
  selected = false,
  onToggleSelect,
}) {
  const state = paymentState(bill);
  const paid = state === "paid";
  const partial = state === "partial";
  const paidAmount = paidOf(bill);
  const left = remainingOf(bill);
  const days = daysUntil(bill.due_date);
  const overdue = !paid && days !== null && days < 0;
  const recurring = isRecurring(bill);
  const isSave = category?.kind === "save";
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
              ? `${isSave ? "Saved" : "Paid"} ${formatDate(bill.paid_date) !== "No date" ? formatDate(bill.paid_date) : ""}`.trim()
              : dueLabel(bill.due_date)}
          </span>
          {recurring ? <Repeat className="h-3 w-3 shrink-0 opacity-70" strokeWidth={2.2} /> : null}
        </div>
        {partial ? (
          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progressOf(bill)}%` }} />
          </div>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className={`text-[14px] font-medium tnum ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
          {formatMoney(paid ? bill.amount : left, currency)}
        </p>
        {partial ? (
          <p className="mt-0.5 text-[10.5px] text-muted-foreground tnum">{formatMoney(paidAmount, currency)} paid</p>
        ) : null}
      </div>
      {onDuplicate && !selectable ? (
        <button
          type="button"
          onClick={() => onDuplicate(bill)}
          aria-label={`Duplicate ${bill.title}`}
          className="pointer-events-auto grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground/70 transition-colors hover:bg-secondary hover:text-foreground"
        >
          <Copy className="h-3.5 w-3.5" strokeWidth={1.9} />
        </button>
      ) : null}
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
          aria-label={paid ? `Mark ${bill.title} as unpaid` : `Mark ${bill.title} as ${isSave ? "saved" : "paid"}`}
          className={`pointer-events-auto grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition-all ${
            paid
              ? "border-primary bg-primary text-primary-foreground"
              : partial
                ? "border-primary bg-background hover:bg-primary/10"
                : "border-border bg-background hover:border-primary/60"
          }`}
        >
          {paid ? (
            <Check className="h-3 w-3" strokeWidth={3} />
          ) : partial ? (
            <span className="h-[8px] w-[8px] rounded-full bg-primary" />
          ) : null}
        </button>
        {body}
      </div>
    </li>
  );
}