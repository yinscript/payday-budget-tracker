import { X } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";
import { paymentsOf } from "@/lib/payments";

/** Every payment recorded on a bill, newest first. */
export function PaymentHistory({ bill, currency, onRemove }) {
  const payments = paymentsOf(bill);
  if (!payments.length) return null;

  return (
    <section>
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Payment history
        </h2>
        <span className="text-[11px] text-muted-foreground tnum">
          {payments.length} {payments.length === 1 ? "payment" : "payments"}
        </span>
      </div>
      <ul className="mt-2 divide-y divide-border/60 overflow-hidden rounded-[18px] border border-border/70 bg-card">
        {[...payments].reverse().map((payment) => (
          <li key={payment.id} className="flex items-center gap-2 px-3.5 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium tnum">{formatMoney(payment.amount, currency)}</p>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                {formatDate(payment.date, { year: "numeric" })}
                {payment.note ? ` · ${payment.note}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRemove(payment)}
              aria-label="Remove this payment"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}