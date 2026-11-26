import { Link } from "@tanstack/react-router";
import { Wallet } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/format";

export function AllowanceCard({ allowance, currency }) {
  const { salary, due, left, perDay, daysLeft, paydayISO, billsCount, shortfall } = allowance;
  const payday = formatDate(paydayISO, { month: "short", day: "numeric" });

  if (!salary) {
    return (
      <section className="rounded-[22px] border border-dashed border-border bg-card/60 p-5">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Allowance</p>
        </div>
        <p className="mt-2 font-heading text-[18px] leading-tight">Know what you can spend each day</p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          Add the amount you receive each payday and we'll work out what's safe to spend until {payday}.
        </p>
        <Link
          to="/settings"
          className="mt-3.5 inline-flex rounded-full bg-primary px-4 py-2 text-[12.5px] font-medium text-primary-foreground"
        >
          Add your salary
        </Link>
      </section>
    );
  }

  const usedShare = Math.min(100, Math.round((due / salary) * 100));

  return (
    <section className="rounded-[22px] border border-border/70 bg-card p-5">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Wallet className="h-4 w-4 text-muted-foreground" strokeWidth={1.8} />
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">Allowance</p>
        </div>
        <span className="text-[11.5px] text-muted-foreground">until {payday}</span>
      </div>

      <div className="mt-3 flex items-baseline gap-1.5">
        <p className={`font-heading text-[34px] leading-none tnum ${shortfall ? "text-destructive" : "text-foreground"}`}>
          {formatMoney(perDay, currency)}
        </p>
        <span className="text-[12.5px] text-muted-foreground">/ day</span>
      </div>
      <p className="mt-1.5 text-[12px] text-muted-foreground">
        {shortfall
          ? `Bills are ${formatMoney(Math.abs(left), currency)} more than this payday's salary.`
          : `${daysLeft} ${daysLeft === 1 ? "day" : "days"} to go · ${formatMoney(left, currency)} left after bills`}
      </p>

      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className={`h-full rounded-full transition-all duration-700 ${shortfall ? "bg-destructive" : "bg-primary"}`}
          style={{ width: `${usedShare}%` }}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border/70 pt-3.5">
        <Stat label="Salary" value={formatMoney(salary, currency)} />
        <Stat label={`Bills (${billsCount})`} value={formatMoney(due, currency)} />
        <Stat
          label="Left"
          value={formatMoney(left, currency)}
          tone={shortfall ? "text-destructive" : "text-primary"}
        />
      </div>
    </section>
  );
}

function Stat({ label, value, tone = "text-foreground" }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.12em] text-muted-foreground">{label}</p>
      <p className={`mt-0.5 text-[13px] font-medium tnum ${tone}`}>{value}</p>
    </div>
  );
}