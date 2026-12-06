import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Pencil, Plus, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useBillsData } from "@/hooks/useBillsData";
import { CURRENCIES } from "@/lib/format";
import { CATEGORY_KINDS, nextColor, paletteOf } from "@/lib/categories";
import { SCHEDULES } from "@/lib/payCycle";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SalaryCard } from "@/components/SalaryCard";
import { PaydayIncomeCard } from "@/components/PaydayIncomeCard";
import { HouseholdCard } from "@/components/HouseholdCard";
import { CategoryEditor } from "@/components/CategoryEditor";
import { PayListsCard } from "@/components/PayListsCard";

export const Route = createFileRoute("/_authed/settings")({ component: SettingsPage });

function SettingsPage() {
  const { user, refresh, logout } = useAuth();
  const { categories, incomes, lists, prefs, reload } = useBillsData();
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [newName, setNewName] = useState("");
  const [newKind, setNewKind] = useState("pay");
  const [editingCategory, setEditingCategory] = useState(null);

  const savePrefs = async (patch) => {
    setSavingPrefs(true);
    await base44.auth.updateMe(patch);
    await refresh();
    setSavingPrefs(false);
  };

  const addCategory = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    await base44.entities.Category.create({
      name,
      kind: newKind,
      color: nextColor(categories.length),
    });
    setNewName("");
    await reload();
  };

  const removeCategory = async (id) => {
    await base44.entities.Category.delete(id);
    await reload();
  };

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">Settings</p>
        <h1 className="mt-1.5 font-heading text-[30px] leading-none tracking-[-0.02em]">Your setup</h1>
        <p className="mt-2 text-[13px] text-muted-foreground">
          {user?.full_name ? `Signed in as ${user.full_name}` : "Signed in"}
        </p>
      </header>

      <section>
        <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Pay schedule</h2>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {SCHEDULES.map((opt) => {
            const active = prefs.pay_schedule === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={savingPrefs}
                onClick={() => savePrefs({ pay_schedule: opt.value })}
                className={`rounded-[16px] border px-4 py-3.5 text-left transition-colors ${
                  active ? "border-primary/30 bg-primary/10" : "border-border/80 bg-card hover:border-border"
                }`}
              >
                <span className={`block text-[13px] font-medium ${active ? "text-primary" : "text-foreground"}`}>
                  {opt.label}
                </span>
                <span className="mt-0.5 block text-[11.5px] text-muted-foreground">
                  {opt.value === "semi_monthly" ? "1st–15th, 16th–end" : "14-day cycles"}
                </span>
              </button>
            );
          })}
        </div>

        {prefs.pay_schedule === "biweekly" && (
          <div className="mt-3 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
            <label htmlFor="anchor" className="text-[12px] text-muted-foreground">
              A recent payday
            </label>
            <Input
              id="anchor"
              type="date"
              value={prefs.pay_anchor || ""}
              onChange={(e) => savePrefs({ pay_anchor: e.target.value })}
              className="mt-1.5 h-11 rounded-xl"
            />
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
              Every cycle is counted forward from this date.
            </p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Currency</h2>
        <Select value={prefs.currency} onValueChange={(v) => savePrefs({ currency: v })}>
          <SelectTrigger className="mt-2.5 h-12 rounded-[16px] bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCIES.map((c) => (
              <SelectItem key={c.code} value={c.code}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <PaydayIncomeCard incomes={incomes} prefs={prefs} onSaved={reload} />

      <SalaryCard salary={prefs.salary} currency={prefs.currency} onSaved={reload} />

      <HouseholdCard onChanged={reload} />

      <PayListsCard lists={lists} onChanged={reload} />

      <section>
        <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Categories</h2>
        <ul className="mt-2.5 divide-y divide-border/70 overflow-hidden rounded-[18px] border border-border/80 bg-card">
          {categories.map((cat) => (
            <li key={cat.id || cat.name} className="flex items-center gap-3 px-4 py-3">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: paletteOf(cat.color).hex }} />
              <span className="flex-1 text-[13.5px]">{cat.name}</span>
              <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
                {cat.kind === "save" ? "To keep" : "To pay"}
              </span>
              <button
                type="button"
                onClick={() => setEditingCategory(cat)}
                aria-label={`Edit ${cat.name}`}
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeCategory(cat.id)}
                aria-label={`Remove ${cat.name}`}
                className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={addCategory} className="mt-3 flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New category"
            className="h-11 flex-1 rounded-xl bg-card"
          />
          <Select value={newKind} onValueChange={setNewKind}>
            <SelectTrigger className="h-11 w-[104px] rounded-xl bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_KINDS.map((k) => (
                <SelectItem key={k.value} value={k.value}>
                  {k.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <button
            type="submit"
            aria-label="Add category"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </form>

        <CategoryEditor
          open={Boolean(editingCategory)}
          onOpenChange={(value) => setEditingCategory(value ? editingCategory : null)}
          category={editingCategory}
          onSaved={reload}
        />
      </section>

      <section>
        <button
          type="button"
          onClick={logout}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.8} />
          Sign out
        </button>
      </section>
    </div>
  );
}