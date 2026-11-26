import { formatMoney } from "@/lib/format";

export function PaydayCard({ allowance, currency, periodLabel, paid }) {
  const { salary, due, left, perDay, daysLeft, billsCount, shortfall } = allowance;
  const hasIncome = salary > 0;

  return (
    <section className="rounded-[18px] border border-border/70 bg-card p-4">
      <div className="flex items-center justify-between rounded-lg bg-secondary/50 px-3 py-2">
        <span className="text-[11.5px] text-muted-foreground">Income this payday</span>
        <span className="text-[13px] font-medium tnum">
          {hasIncome ? formatMoney(salary, currency) : "Not set"}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] text-muted-foreground">
            {hasIncome ? (shortfall ? "Short by" : "Left to spend") : "Bills this payday"}
          </p>
          <p
            className={`mt-0.5 font-heading text-[30px] leading-none tracking-[-0.02em] tnum ${
              hasIncome && shortfall ? "text-destructive" : ""
            }`}
          >
            {formatMoney(hasIncome ? Math.abs(left) : due, currency)}
          </p>
        </div>
        <p className="shrink-0 pb-0.5 text-right text-[11px] leading-tight text-muted-foreground">
          {hasIncome && !shortfall ? (
            <>
              {formatMoney(perDay, currency)} a day
              <br />
              {daysLeft} {daysLeft === 1 ? "day" : "days"} to go
            </>
          ) : (
            periodLabel
          )}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[11px] text-muted-foreground tnum">
        <span>
          {billsCount} to pay · {formatMoney(due, currency)}
        </span>
        <span>{formatMoney(paid, currency)} paid</span>
      </div>
    </section>
  );
}