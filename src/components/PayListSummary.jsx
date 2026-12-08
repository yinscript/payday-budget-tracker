import { Pencil } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { remainingOf } from "@/lib/payments";

/** The active list's own totals, in place of the payday budget card. */
export function PayListSummary({ list, bills, currency, onEdit }) {
  const open = bills.filter((bill) => bill.status !== "paid");
  const settledBills = bills.filter((bill) => bill.status === "paid");
  const due = open.reduce((total, bill) => total + remainingOf(bill), 0);
  const settled = settledBills.reduce((total, bill) => total + (Number(bill.amount) || 0), 0);

  return (
    <section className="rounded-[18px] border border-border/70 bg-card p-4">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">To pay in this list</p>
          <p className="mt-0.5 font-heading text-[30px] leading-none tracking-[-0.02em] tnum">
            {formatMoney(due, currency)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground tnum">
            {open.length} unpaid · {formatMoney(settled, currency)} settled
          </p>
        </div>
        <div className="shrink-0 pb-0.5 text-right">
          <div className="flex items-center justify-end gap-1">
            <p className="max-w-[150px] truncate text-[11px] leading-tight text-muted-foreground">{list?.name}</p>
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                aria-label="Edit this list"
                className="grid h-6 w-6 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Pencil className="h-3 w-3" strokeWidth={1.9} />
              </button>
            ) : null}
          </div>
          {list?.pay_date ? (
            <p className="text-[11px] leading-tight text-muted-foreground">
              {formatDate(list.pay_date, { weekday: "short" })}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}