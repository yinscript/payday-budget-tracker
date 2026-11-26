import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, Download, Plus, Settings2, X } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/AuthContext";
import { setBillStatus } from "@/lib/server-fns";
import { useBillsData } from "@/hooks/useBillsData";
import { getPeriod } from "@/lib/payCycle";
import { getAllowance } from "@/lib/allowance";
import { incomeForPeriod, incomeRecordFor, savePaydayIncome } from "@/lib/paydayIncome";
import { formatMoney, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { PaydayCard } from "@/components/PaydayCard";
import { BillCard } from "@/components/BillCard";
import { BillForm } from "@/components/BillForm";
import { BreakdownDialog } from "@/components/BreakdownDialog";

export const Route = createFileRoute("/_authed/")({ component: BillsPage });

function BillsPage() {
  const { user } = useAuth();
  const { bills, categories, incomes, prefs, loading, error, reload } = useBillsData();
  const runSetStatus = useServerFn(setBillStatus);

  const [scope, setScope] = useState("period");
  const [activeCat, setActiveCat] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [shareOpen, setShareOpen] = useState(false);

  const period = useMemo(() => getPeriod(prefs), [prefs]);
  const monthName = new Date().toLocaleDateString("en-US", { month: "long" });
  const firstName = (user?.full_name || "").split(" ")[0];

  const income = incomeForPeriod(incomes, prefs, period.startISO);
  const incomeRecord = incomeRecordFor(incomes, period.startISO);
  const allowance = useMemo(() => getAllowance(prefs, bills, income), [prefs, bills, income]);

  const sum = (list) => list.reduce((total, b) => total + (Number(b.amount) || 0), 0);

  const periodBills = useMemo(
    () => bills.filter((b) => b.due_date && b.due_date >= period.startISO && b.due_date <= period.endISO),
    [bills, period],
  );

  const source = scope === "period" ? periodBills : bills;
  const visible = activeCat === "all" ? source : source.filter((b) => b.category === activeCat);

  const paid = sum(periodBills.filter((b) => b.status === "paid"));

  const dueSoon = bills.filter((b) => {
    if (b.status === "paid") return false;
    const days = daysUntil(b.due_date);
    return days !== null && days <= 7;
  }).length;

  const selectedBills = useMemo(
    () => bills.filter((b) => selected.includes(b.id)),
    [bills, selected],
  );
  const selectedTotal = sum(selectedBills);

  const togglePaid = async (bill) => {
    await runSetStatus({ data: { id: bill.id, paid: bill.status !== "paid" } });
    await reload();
  };

  const toggleSelect = (bill) => {
    setSelected((list) => (list.includes(bill.id) ? list.filter((id) => id !== bill.id) : [...list, bill.id]));
  };

  const selectAll = () => {
    const openIds = visible.filter((b) => b.status !== "paid").map((b) => b.id);
    setSelected((list) => (openIds.every((id) => list.includes(id)) ? [] : openIds));
  };

  const exitSelect = () => {
    setSelectMode(false);
    setSelected([]);
  };

  const saveIncome = async (amount) => {
    await savePaydayIncome({
      record: incomeRecord,
      periodStartISO: period.startISO,
      amount,
      householdId: user?.household_id || user?.id || "",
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

      <PaydayCard
        allowance={allowance}
        currency={prefs.currency}
        periodLabel={period.label}
        paid={paid}
        onSaveIncome={saveIncome}
      />

      {dueSoon > 0 ? (
        <Link
          to="/reminders"
          className="flex items-center gap-2.5 px-1 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          <BellRing className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
          <span className="flex-1">
            {dueSoon} {dueSoon === 1 ? "bill needs" : "bills need"} attention in the next 7 days
          </span>
          <span className="font-medium">View</span>
        </Link>
      ) : null}

      {error ? (
        <div className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-[12.5px] text-muted-foreground">
          {error}
          <button type="button" onClick={reload} className="font-medium text-primary">
            Try again
          </button>
        </div>
      ) : null}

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

        <div className="-mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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

        <div className="mt-3 flex items-center justify-between text-[12px] text-muted-foreground">
          <span>
            {visible.length} {visible.length === 1 ? "bill" : "bills"}
          </span>
          <div className="flex items-center gap-3">
            <span className="tnum">
              Total <span className="font-medium text-foreground">{formatMoney(sum(visible), prefs.currency)}</span>
            </span>
            {!selectMode && visible.length > 0 ? (
              <button
                type="button"
                onClick={() => setSelectMode(true)}
                className="text-[12px] font-medium text-primary"
              >
                Select
              </button>
            ) : null}
          </div>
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
                selectable={selectMode}
                selected={selected.includes(bill.id)}
                onToggleSelect={toggleSelect}
              />
            ))}
          </ul>
        )}
      </section>

      {selectMode ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-30">
          <div className="mx-auto w-full max-w-[560px] px-5 md:max-w-[640px]">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-border bg-card px-3 py-2 shadow-[0_18px_34px_-22px_rgba(22,48,42,0.55)]">
              <button
                type="button"
                onClick={selectAll}
                className="rounded-full px-2 py-1 text-[11.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                All
              </button>
              <span className="flex-1 truncate text-[12px] tnum text-muted-foreground">
                {selectedBills.length} selected ·{" "}
                <span className="font-medium text-foreground">{formatMoney(selectedTotal, prefs.currency)}</span>
              </span>
              <button
                type="button"
                onClick={exitSelect}
                aria-label="Cancel selection"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                disabled={selectedBills.length === 0}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[12px] font-medium text-primary-foreground disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
                Image
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none fixed inset-x-0 bottom-[86px] z-30">
          <div className="mx-auto flex w-full max-w-[560px] justify-end px-5 md:max-w-[640px]">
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
      )}

      <BillForm
        open={formOpen}
        onOpenChange={setFormOpen}
        initial={editing}
        categories={categories}
        onSaved={reload}
      />

      <BreakdownDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        items={selectedBills}
        currency={prefs.currency}
        periodLabel={scope === "period" ? period.label : "Selected bills"}
        userName={user?.full_name || ""}
      />
    </div>
  );
}

function FilterChip({ active, onClick, label, color }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
        active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {color ? (
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color, opacity: active ? 1 : 0.5 }}
        />
      ) : null}
      {label}
    </button>
  );
}