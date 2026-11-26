import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { getPeriod } from "@/lib/payCycle";
import { incomeForPeriod, incomeRecordFor, savePaydayIncome } from "@/lib/paydayIncome";
import { formatMoney } from "@/lib/format";
import { CalcAmountInput } from "@/components/CalcAmountInput";

/** The amount actually received for the pay period running right now. */
export function PaydayIncomeCard({ incomes, prefs, onSaved }) {
  const { user } = useAuth();
  const period = getPeriod(prefs);
  const current = incomeForPeriod(incomes, prefs, period.startISO);
  const record = incomeRecordFor(incomes, period.startISO);

  const [value, setValue] = useState(current);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(current);
  }, [current]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    await savePaydayIncome({
      record,
      periodStartISO: period.startISO,
      amount: value,
      householdId: user?.household_id || user?.id || "",
    });
    await onSaved?.();
    setSaving(false);
    setSaved(true);
  };

  return (
    <section>
      <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Income this payday</h2>
      <form onSubmit={save} className="mt-2.5 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
        <label htmlFor="payday-income" className="text-[12px] text-muted-foreground">
          What you actually received for {period.label}
        </label>
        <div className="mt-1.5">
          <CalcAmountInput id="payday-income" value={value} onChange={setValue} currency={prefs.currency} />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[12.5px] font-medium text-primary-foreground disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save for this payday"}
        </button>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          {saved
            ? `Saved — ${formatMoney(Number(value) || 0, prefs.currency)} for this payday.`
            : "Only this pay period changes; other paydays keep their own amount."}
        </p>
      </form>
    </section>
  );
}