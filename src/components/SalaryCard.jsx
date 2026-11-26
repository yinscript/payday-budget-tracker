import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { formatMoney } from "@/lib/format";
import { Input } from "@/components/ui/input";

export function SalaryCard({ salary, currency, onSaved }) {
  const { refresh } = useAuth();
  const [value, setValue] = useState(salary ? String(salary) : "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setValue(salary ? String(salary) : "");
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
      <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Salary</h2>
      <form onSubmit={save} className="mt-2.5 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
        <label htmlFor="salary" className="text-[12px] text-muted-foreground">
          Amount you receive each payday
        </label>
        <div className="mt-1.5 flex gap-2">
          <Input
            id="salary"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
            }}
            placeholder="0"
            className="h-11 flex-1 rounded-xl tnum"
          />
          <button
            type="submit"
            disabled={saving}
            className="flex h-11 shrink-0 items-center justify-center rounded-xl bg-primary px-4 text-[12.5px] font-medium text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          {saved
            ? `Saved — ${formatMoney(Number(value) || 0, currency)} per payday.`
            : "Your allowance on the Bills screen is worked out from this."}
        </p>
      </form>
    </section>
  );
}