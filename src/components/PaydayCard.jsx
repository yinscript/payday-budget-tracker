import { useState } from "react";
import { Check, Loader2, Pencil } from "lucide-react";
import { formatMoney } from "@/lib/format";
import { CalcAmountInput } from "@/components/CalcAmountInput";

export function PaydayCard({ allowance, currency, periodLabel, paid, onSaveIncome }) {
  const { salary, due, left, perDay, daysLeft, billsCount, shortfall } = allowance;
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(salary || 0);
  const [saving, setSaving] = useState(false);
  const hasIncome = salary > 0;

  const startEdit = () => {
    setAmount(salary || 0);
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSaveIncome(Number(amount) || 0);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-[24px] border border-border/70 bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">This payday</p>
        <p className="text-[11.5px] text-muted-foreground">{periodLabel}</p>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11.5px] text-muted-foreground">
            {hasIncome ? (shortfall ? "Short by" : "Left to spend") : "Bills this payday"}
          </p>
          <p
            className={`mt-1 font-heading text-[38px] leading-none tracking-[-0.02em] tnum ${
              hasIncome && shortfall ? "text-destructive" : ""
            }`}
          >
            {formatMoney(hasIncome ? Math.abs(left) : due, currency)}
          </p>
        </div>
        {hasIncome && !shortfall ? (
          <p className="shrink-0 pb-1 text-right text-[11.5px] leading-tight text-muted-foreground">
            {formatMoney(perDay, currency)}
            <br />a day · {daysLeft} {daysLeft === 1 ? "day" : "days"}
          </p>
        ) : null}
      </div>

      {hasIncome ? (
        <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className={`h-full rounded-full transition-all duration-700 ${shortfall ? "bg-destructive" : "bg-primary/70"}`}
            style={{ width: `${Math.min(100, Math.round((due / salary) * 100))}%` }}
          />
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3 text-[12px] text-muted-foreground">
        <span>
          {billsCount} to pay
        </span>
        <span className="tnum">{formatMoney(due, currency)}</span>
        <span className="tnum">{formatMoney(paid, currency)} paid</span>
      </div>

      {editing ? (
        <div className="mt-3 rounded-[16px] border border-border/80 bg-secondary/40 p-3">
          <p className="text-[11.5px] text-muted-foreground">Income for {periodLabel}</p>
          <CalcAmountInput value={salary} onChange={setAmount} currency={currency} className="mt-1.5" autoFocus />
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-9 rounded-xl border border-border bg-card px-3.5 text-[12px] font-medium text-muted-foreground"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary text-[12px] font-medium text-primary-foreground disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" strokeWidth={2.6} />}
              Save income
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={startEdit}
          className="mt-3 flex w-full items-center justify-between rounded-[14px] bg-secondary/50 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary"
        >
          <span className="text-[12px] text-muted-foreground">Income this payday</span>
          <span className="flex items-center gap-1.5 text-[13px] font-medium tnum">
            {hasIncome ? formatMoney(salary, currency) : "Set amount"}
            <Pencil className="h-3 w-3 text-muted-foreground" strokeWidth={2} />
          </span>
        </button>
      )}
    </section>
  );
}