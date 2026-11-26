import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { formatMoney } from "@/lib/format";
import { CalcAmountInput } from "@/components/CalcAmountInput";

export function SalaryCard({ salary, currency, onSaved }) {
  const { refresh } = useAuth();
  const [value, setValue] = useState(Number(salary) || 0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(Number(salary) || 0);
  }, [salary]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    await base44.auth.updateMe({ salary: Number(value) || 0 });
    await refresh();
    await onSaved?.();
    setSaving(false);
    setSaved(true);
  };

  return (
    <section>
      <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Default payday income</h2>
      <form onSubmit={save} className="mt-2.5 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
        <label htmlFor="salary" className="text-[12px] text-muted-foreground">
          The usual amount you receive each payday
        </label>
        <div className="mt-1.5">
          <CalcAmountInput id="salary" value={salary} onChange={setValue} currency={currency} />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[12.5px] font-medium text-primary-foreground disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save default"}
        </button>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          {saved
            ? `Saved — ${formatMoney(Number(value) || 0, currency)} per payday.`
            : "Any payday you haven't set separately on the Bills screen uses this."}
        </p>
      </form>
    </section>
  );
}