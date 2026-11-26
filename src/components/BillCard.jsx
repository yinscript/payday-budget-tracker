import { Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { formatMoney, formatDate, dueLabel, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";

export function BillCard({ bill, category, currency, onTogglePaid }) {
  const paid = bill.status === "paid";
  const palette = paletteOf(category?.color);
  const days = daysUntil(bill.due_date);
  const overdue = !paid && days !== null && days < 0;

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

        <div className="min-w-0 flex-1">
          <p className={`truncate text-[15px] font-medium ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
            {bill.title}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: palette.hex }} />
            <span className="truncate">{bill.category || "Uncategorised"}</span>
            <span className="opacity-40">·</span>
            <span className={overdue ? "text-destructive" : ""}>
              {paid ? `Paid ${formatDate(bill.paid_date) !== "No date" ? formatDate(bill.paid_date) : ""}`.trim() : dueLabel(bill.due_date)}
            </span>
          </div>
        </div>

        <div className="shrink-0 text-right">
          <p className={`text-[15px] font-medium tnum ${paid ? "text-muted-foreground" : "text-foreground"}`}>
            {formatMoney(bill.amount, currency)}
          </p>
          {bill.receipt_uri ? <p className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">Receipt</p> : null}
        </div>
      </div>
    </li>
  );
}