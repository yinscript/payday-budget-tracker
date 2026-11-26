import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, Plus, Settings2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useBillsData } from "@/hooks/useBillsData";
import { getPeriod } from "@/lib/payCycle";
import { getAllowance } from "@/lib/allowance";
import { formatMoney, daysUntil, toISO } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { SummaryCard } from "@/components/SummaryCard";
import { AllowanceCard } from "@/components/AllowanceCard";
import { BillCard } from "@/components/BillCard";
import { BillForm } from "@/components/BillForm";

export const Route = createFileRoute("/_authed/")({ component: BillsPage });

function BillsPage() {
  const { user } = useAuth();
  const { bills, categories, prefs, loading, error, reload } = useBillsData();
  const [scope, setScope] = useState("period");
  const [activeCat, setActiveCat] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const period = useMemo(() => getPeriod(prefs), [prefs]);
  const monthName = new Date().toLocaleDateString("en-US", { month: "long" });
  const firstName = (user?.full_name || "").split(" ")[0];
  const allowance = useMemo(() => getAllowance(prefs, bills), [prefs, bills]);

  const sum = (list) => list.reduce((total, b) => total + (Number(b.amount) || 0), 0);
  const kindOf = (name) => categories.find((c) => c.name === name)?.kind || "pay";

  const periodBills = useMemo(
    () => bills.filter((b) => b.due_date && b.due_date >= period.startISO && b.due_date <= period.endISO),
    [bills, period],
  );

  const source = scope === "period" ? periodBills : bills;
  const visible = activeCat === "all" ? source : source.filter((b) => b.category === activeCat);

  const paid = sum(periodBills.filter((b) => b.status === "paid"));
  const total = sum(periodBills);
  const toKeep = sum(periodBills.filter((b) => kindOf(b.category) === "save"));
  const toPay = sum(periodBills.filter((b) => kindOf(b.category) !== "save"));

  const dueSoon = bills.filter((b) => {
    if (b.status === "paid") return false;
    const days = daysUntil(b.due_date);
    return days !== null && days <= 7;
  }).length;

  const togglePaid = async (bill) => {
    const isPaid = bill.status === "paid";
    await base44.entities.Bill.update(bill.id, {
      status: isPaid ? "unpaid" : "paid",
      paid_date: isPaid ? "" : toISO(new Date()),
    });
    await reload();
  };

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">Payday</p>
          <h1 className="mt-1.5 font-heading text-[34px] leading-none tracking-[-0.02em]">{monthName}</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {firstName ? `Hi ${firstName} — here's` : "Here's"} what's on your plate.
          </p>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <Settings2 className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </Link>
      </header>

      <SummaryCard
        periodLabel={period.label}
        total={total}
        paid={paid}
        toPay={toPay}
        toKeep={toKeep}
        currency={prefs.currency}
        count={periodBills.length}
      />

      <AllowanceCard allowance={allowance} currency={prefs.currency} />

      {dueSoon > 0 && (
        <Link
          to="/reminders"
          className="flex items-center gap-3 rounded-2xl border border-[#EBCFC4] bg-[#F8E9E2] px-4 py-3 text-[#8E4429] transition-colors hover:bg-[#F5E1D8]"
        >
          <BellRing className="h-4 w-4 shrink-0" strokeWidth={2} />
          <span className="flex-1 text-[13px] font-medium">
            {dueSoon} {dueSoon === 1 ? "bill needs" : "bills need"} attention in the next 7 days
          </span>
          <span className="text-[12px] opacity-70">View</span>
        </Link>
      )}

      {error && (
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-[12.5px] text-muted-foreground">
          {error}
          <button type="button" onClick={reload} className="font-medium text-primary">
            Try again
          </button>
        </div>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-[20px] tracking-[-0.01em]">Bills</h2>
          <div className="flex rounded-full border border-border/80 bg-card p-0.5">
            {[
              { value: "period", label: "This payday" },
              { value: "all", label: "All" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setScope(opt.value)}
                className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                  scope === opt.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <FilterChip active={activeCat === "all"} onClick={() => setActiveCat("all")} label="All" />
          {categories.map((cat) => (
            <FilterChip
              key={cat.id || cat.name}
              active={activeCat === cat.name}
              onClick={() => setActiveCat(cat.name)}
              label={cat.name}
              color={paletteOf(cat.color).hex}
            />
          ))}
        </div>

        <div className="mt-4 flex items-baseline justify-between text-[12px] text-muted-foreground">
          <span>
            {visible.length} {visible.length === 1 ? "bill" : "bills"}
          </span>
          <span className="tnum">
            Total <span className="font-medium text-foreground">{formatMoney(sum(visible), prefs.currency)}</span>
          </span>
        </div>

        {loading ? (
          <div className="mt-3 space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-[68px] animate-pulse rounded-[18px] border border-border/60 bg-card/70" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-3 rounded-[18px] border border-dashed border-border bg-card/50 px-6 py-10 text-center">
            <p className="font-heading text-[17px]">Nothing here yet</p>
            <p className="mx-auto mt-1.5 max-w-[240px] text-[12.5px] leading-relaxed text-muted-foreground">
              Add your first bill for this payday and it will show up right here.
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-4 rounded-full border border-border bg-card px-4 py-2 text-[12.5px] font-medium text-foreground"
            >
              Add a bill
            </button>
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {visible.map((bill) => (
              <BillCard
                key={bill.id}
                bill={bill}
                category={categories.find((c) => c.name === bill.category)}
                currency={prefs.currency}
                onTogglePaid={togglePaid}
              />
            ))}
          </ul>
        )}
      </section>

      <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-30">
        <div className="mx-auto flex w-full max-w-[520px] justify-end px-5">
          <button
            type="button"
            onClick={openNew}
            className="pointer-events-auto flex items-center gap-2 rounded-full bg-primary px-5 py-3.5 text-[13px] font-medium text-primary-foreground shadow-[0_18px_34px_-16px_rgba(22,48,42,0.85)] transition-transform active:scale-[0.97]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Add bill
          </button>
        </div>
      </div>

      <BillForm
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        categories={categories}
        onSaved={reload}
      />
    </div>
  );
}

function FilterChip({ active, onClick, label, color }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
        active
          ? "border-primary/25 bg-primary/10 text-primary"
          : "border-border/80 bg-card text-muted-foreground hover:text-foreground"
      }`}
    >
      {color && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />}
      {label}
    </button>
  );
}