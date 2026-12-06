import { formatDate, formatMoney } from "@/lib/format";
import { remainingOf } from "@/lib/payments";

/** The active list's own totals, in place of the payday budget card. */
export function PayListSummary({ list, bills, currency }) {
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
        <p className="shrink-0 pb-0.5 text-right text-[11px] leading-tight text-muted-foreground">
          {list?.name}
          {list?.pay_date ? (
            <>
              <br />
              {formatDate(list.pay_date, { weekday: "short" })}
            </>
          ) : null}
        </p>
      </div>
    </section>
  );
}