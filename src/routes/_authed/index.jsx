import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { markBillsPaid, setBillStatus } from "@/lib/server-fns";
import { useBillsData } from "@/hooks/useBillsData";
import { getPeriod } from "@/lib/payCycle";
import { getAllowance } from "@/lib/allowance";
import { incomeForPeriod } from "@/lib/paydayIncome";
import { formatMoney } from "@/lib/format";
import { paidOf, paymentState, remainingOf, withRemaining } from "@/lib/payments";
import { groupBills, matchesWhen, GROUP_MODES, WHEN_FILTERS } from "@/lib/billGroups";
import { isSaveCategory } from "@/lib/categories";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaydayCard } from "@/components/PaydayCard";
import { BillGroups } from "@/components/BillGroups";
import { BillRow } from "@/components/BillRow";
import { BulkBar } from "@/components/BulkBar";
import { BillForm } from "@/components/BillForm";
import { BreakdownDialog } from "@/components/BreakdownDialog";
import { PayListBar } from "@/components/PayListBar";
import { PayListSummary } from "@/components/PayListSummary";
import { PayListDialog } from "@/components/PayListDialog";
import { MoveToListDialog } from "@/components/MoveToListDialog";
import { setActiveListId, useActiveListId } from "@/lib/activeList";
import { snapshot, undoable } from "@/lib/undo";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/")({ component: BillsPage });

function BillsPage() {
  const { user } = useAuth();
  const { bills, categories, incomes, lists, prefs, loading, error, reload } = useBillsData();
  const activeListId = useActiveListId();
  const runSetStatus = useServerFn(setBillStatus);
  const runMarkPaid = useServerFn(markBillsPaid);

  const [scope, setScope] = useState("period");
  const [activeCat, setActiveCat] = useState("all");
  const [when, setWhen] = useState("any");
  const [groupBy, setGroupBy] = useState("category");
  const [formOpen, setFormOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [shareOpen, setShareOpen] = useState(false);
  const [showPaid, setShowPaid] = useState(false);
  const [marking, setMarking] = useState(false);
  const [listDialogOpen, setListDialogOpen] = useState(false);
  const [editingList, setEditingList] = useState(null);
  const [duplicating, setDuplicating] = useState(null);
  const [editingBill, setEditingBill] = useState(null);
  const [deletingBill, setDeletingBill] = useState(null);
  const [movingBill, setMovingBill] = useState(null);

  const period = useMemo(() => getPeriod(prefs), [prefs]);
  // Archived lists keep their bills but step out of the way on the dashboard.
  const activeLists = useMemo(() => lists.filter((list) => !list.archived), [lists]);
  // A list is its own scope: its bills and its own totals.
  const activeList = activeLists.find((list) => list.id === activeListId) || null;
  const scopedListId = activeList?.id || null;
  const monthName = new Date().toLocaleDateString("en-US", { month: "long" });
  const firstName = (user?.full_name || "").split(" ")[0];

  const income = incomeForPeriod(incomes, prefs, period.startISO);
  const allowance = useMemo(() => getAllowance(prefs, bills, income), [prefs, bills, income]);

  const sum = (list) => list.reduce((total, b) => total + (Number(b.amount) || 0), 0);
  const sumLeft = (list) => list.reduce((total, b) => total + remainingOf(b), 0);

  const periodBills = useMemo(
    () => bills.filter((b) => b.due_date && b.due_date >= period.startISO && b.due_date <= period.endISO),
    [bills, period],
  );

  const listBills = useMemo(
    () => (scopedListId ? bills.filter((bill) => bill.list_id === scopedListId) : bills),
    [bills, scopedListId],
  );

  const inScope = scopedListId ? listBills : scope === "period" ? periodBills : bills;
  const inCategory = activeCat === "all" ? inScope : inScope.filter((b) => b.category === activeCat);
  const unpaid = inCategory.filter((b) => b.status !== "paid" && matchesWhen(b, when));
  const paidBills = inCategory.filter((b) => b.status === "paid");

  const groups = groupBills(unpaid, groupBy, categories);
  const unpaidTotal = sumLeft(unpaid);
  const partPaidCount = unpaid.filter((b) => paymentState(b) === "partial").length;
  const paidTotal = sum(paidBills);
  const paidThisPeriod = periodBills.reduce((total, b) => total + paidOf(b), 0);

  const selectedBills = useMemo(() => bills.filter((b) => selected.includes(b.id)), [bills, selected]);
  const selectedTotal = sumLeft(selectedBills);

  // Bills that only set money aside read as "saved", not "paid".
  const paidIsSave = paidBills.length > 0 && paidBills.every((b) => isSaveCategory(categories, b.category));
  const selectedIsSave =
    selectedBills.length > 0 && selectedBills.every((b) => isSaveCategory(categories, b.category));

  const togglePaid = async (bill) => {
    await runSetStatus({ data: { id: bill.id, paid: bill.status !== "paid" } });
    await reload();
  };

  // Inside a list, removing a bill only takes it out of that list; the bill
  // itself (and anything in the other lists) is left alone.
  const removeFromListOnly = Boolean(scopedListId && deletingBill?.list_id === scopedListId);

  const removeBill = async () => {
    if (!deletingBill) return;
    const target = deletingBill;
    setDeletingBill(null);

    if (removeFromListOnly) {
      await base44.entities.Bill.update(target.id, { list_id: "" });
      await reload();
      undoable("Removed from this list", async () => {
        await base44.entities.Bill.update(target.id, { list_id: target.list_id });
        await reload();
      });
      return;
    }

    await base44.entities.Bill.delete(target.id);
    await reload();
    undoable("Bill deleted", async () => {
      await base44.entities.Bill.create(snapshot(target));
      await reload();
    });
  };

  // Saving an edit keeps the old version around so the change can be undone.
  const onBillEdited = async () => {
    const previous = editingBill;
    await reload();
    if (!previous?.id) return;
    undoable("Bill updated", async () => {
      await base44.entities.Bill.update(previous.id, snapshot(previous));
      await reload();
    });
  };

  const toggleSelect = (bill) => {
    setSelected((list) => (list.includes(bill.id) ? list.filter((id) => id !== bill.id) : [...list, bill.id]));
  };

  const selectAll = () => {
    const ids = unpaid.map((b) => b.id);
    setSelected((list) => (ids.every((id) => list.includes(id)) ? [] : ids));
  };

  const exitSelect = () => {
    setSelectMode(false);
    setSelected([]);
  };

  const markSelectedPaid = async () => {
    const ids = selectedBills.filter((b) => b.status !== "paid").map((b) => b.id);
    if (!ids.length) return;
    setMarking(true);
    try {
      const result = await runMarkPaid({ data: { ids } });
      toast.success(`${result?.paid ?? ids.length} marked ${selectedIsSave ? "saved" : "paid"}`);
      exitSelect();
      await reload();
    } catch {
      toast.error("Couldn't mark those bills paid.");
    } finally {
      setMarking(false);
    }
  };

  const openNew = () => {
    setFormOpen(true);
  };

  // Moving only makes sense once there's another list to move into.
  const onMoveBill = activeLists.length ? (bill) => setMovingBill(bill) : undefined;

  const scopeEmpty = !loading && inScope.length === 0;
  const filteredEmpty = !loading && !scopeEmpty && groups.length === 0 && paidBills.length === 0;

  return (
    <div className="space-y-4">
      <header className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">Payday</p>
          <h1 className="mt-1 font-heading text-[30px] leading-none tracking-[-0.02em]">{monthName}</h1>
          <p className="mt-1.5 text-[12.5px] text-muted-foreground">
            {firstName ? `Hi ${firstName} — here's` : "Here's"} what's on your plate.
          </p>
        </div>
        <Link
          to="/settings"
          aria-label="Settings"
          className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <Settings2 className="h-[17px] w-[17px]" strokeWidth={1.8} />
        </Link>
      </header>

      <PayListBar
        lists={activeLists}
        activeId={scopedListId}
        onSelect={(id) => setActiveListId(id)}
        onNew={() => setListDialogOpen(true)}
      />

      {activeList ? (
        <PayListSummary
          list={activeList}
          bills={listBills}
          currency={prefs.currency}
          onEdit={() => setEditingList(activeList)}
        />
      ) : (
        <PaydayCard
          allowance={allowance}
          currency={prefs.currency}
          periodLabel={period.label}
          paid={paidThisPeriod}
        />
      )}

      {error ? (
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-[12px] text-muted-foreground">
          {error}
          <button type="button" onClick={reload} className="font-medium text-primary">
            Try again
          </button>
        </div>
      ) : null}

      <section>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-[18px] tracking-[-0.01em]">{activeList ? activeList.name : "Bills"}</h2>
          {scopedListId ? null : (
            <div className="flex rounded-full border border-border/80 bg-card p-0.5">
              {[
                { value: "period", label: "This payday" },
                { value: "all", label: "All" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setScope(opt.value)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    scope === opt.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5">
          <Select value={activeCat} onValueChange={setActiveCat}>
            <SelectTrigger className="h-9 min-w-0 flex-1 rounded-lg bg-card text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id || cat.name} value={cat.name}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={when} onValueChange={setWhen}>
            <SelectTrigger className="h-9 w-[104px] shrink-0 rounded-lg bg-card text-[12px] sm:w-[122px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {WHEN_FILTERS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {!selectMode && unpaid.length > 0 ? (
            <button
              type="button"
              onClick={() => setSelectMode(true)}
              className="h-9 shrink-0 rounded-lg border border-border bg-card px-3 text-[12px] font-medium text-foreground"
            >
              Select
            </button>
          ) : null}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="text-[11.5px] text-muted-foreground tnum">
            {unpaid.length} unpaid{partPaidCount ? ` (${partPaidCount} part paid)` : ""} ·{" "}
            <span className="font-medium text-foreground">{formatMoney(unpaidTotal, prefs.currency)}</span>
          </p>
          <div className="flex rounded-full border border-border/80 bg-card p-0.5">
            {GROUP_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                onClick={() => setGroupBy(mode.value)}
                className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-colors ${
                  groupBy === mode.value ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-2.5 space-y-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-[14px] border border-border/60 bg-card/70" />
            ))}
          </div>
        ) : scopeEmpty ? (
          <div className="mt-2.5 rounded-[14px] border border-dashed border-border bg-card/50 px-6 py-9 text-center">
            <p className="font-heading text-[16px]">{scopedListId ? "This list is empty" : "Nothing here yet"}</p>
            <p className="mx-auto mt-1 max-w-[240px] text-[12px] leading-relaxed text-muted-foreground">
              {scopedListId
                ? "Add the bills you'll pay from this payroll and they'll stay in this list."
                : "Add your first bill for this payday and it will show up right here."}
            </p>
            <button
              type="button"
              onClick={openNew}
              className="mt-3.5 rounded-full border border-border bg-card px-4 py-1.5 text-[12px] font-medium text-foreground"
            >
              Add a bill
            </button>
          </div>
        ) : filteredEmpty ? (
          <p className="mt-2.5 rounded-[14px] border border-dashed border-border bg-card/50 px-4 py-6 text-center text-[12px] text-muted-foreground">
            No bills match these filters.
          </p>
        ) : (
          <>
            {groups.length ? (
              <div className="mt-2.5">
                <BillGroups
                  groups={groups}
                  categories={categories}
                  currency={prefs.currency}
                  onTogglePaid={togglePaid}
                  onEdit={(bill) => setEditingBill(bill)}
                  onMove={onMoveBill}
                  onDuplicate={(bill) => setDuplicating(bill)}
                  onDelete={(bill) => setDeletingBill(bill)}
                  selectable={selectMode}
                  selected={selected}
                  onToggleSelect={toggleSelect}
                />
              </div>
            ) : paidBills.length && !unpaid.length && activeCat === "all" && when === "any" ? (
              <div className="mt-2.5 rounded-[14px] border border-primary/25 bg-primary/5 px-4 py-6 text-center">
                <p className="font-heading text-[15px] text-primary">
                  {paidIsSave ? "All bills are saved" : "All bills are paid"}
                </p>
                <p className="mt-1 text-[11.5px] text-muted-foreground">
                  {scopedListId ? "Everything in this list is settled." : "Nothing left to pay for this payday."}
                </p>
              </div>
            ) : (
              <p className="mt-2.5 rounded-[14px] border border-dashed border-border bg-card/50 px-4 py-6 text-center text-[12px] text-muted-foreground">
                No unpaid bills match these filters.
              </p>
            )}

            {paidBills.length ? (
              <div className="mt-2.5 overflow-hidden rounded-[14px] border border-border/70 bg-card">
                <button
                  type="button"
                  onClick={() => setShowPaid((value) => !value)}
                  className="flex w-full items-center justify-between px-3.5 py-2 text-left"
                >
                  <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {paidIsSave ? "Saved" : "Paid"}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground tnum">
                    {paidBills.length} · {formatMoney(paidTotal, prefs.currency)}
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showPaid ? "rotate-180" : ""}`} />
                  </span>
                </button>
                {showPaid ? (
                  <ul className="divide-y divide-border/60 border-t border-border/60">
                    {paidBills.map((bill) => (
                      <BillRow
                        key={bill.id}
                        bill={bill}
                        category={categories.find((cat) => cat.name === bill.category)}
                        currency={prefs.currency}
                        onTogglePaid={togglePaid}
                        onEdit={(bill) => setEditingBill(bill)}
                        onMove={onMoveBill}
                        onDuplicate={(bill) => setDuplicating(bill)}
                        onDelete={(bill) => setDeletingBill(bill)}
                      />
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </section>

      {selectMode ? (
        <BulkBar
          count={selectedBills.length}
          total={selectedTotal}
          currency={prefs.currency}
          busy={marking}
          markLabel={selectedIsSave ? "Mark saved" : "Mark paid"}
          onMarkPaid={markSelectedPaid}
          onImage={() => setShareOpen(true)}
          onCancel={exitSelect}
          onSelectAll={selectAll}
        />
      ) : (
        <div className="pointer-events-none fixed inset-x-0 bottom-[76px] z-30">
          <div className="mx-auto flex w-full max-w-[560px] justify-end px-5 md:max-w-[640px]">
            <button
              type="button"
              onClick={openNew}
              className="pointer-events-auto flex items-center gap-1.5 rounded-full bg-primary px-4 py-3 text-[12.5px] font-medium text-primary-foreground shadow-[0_18px_34px_-16px_rgba(22,48,42,0.85)] transition-transform active:scale-[0.97]"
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
        initial={null}
        categories={categories}
        lists={activeLists}
        listId={scopedListId}
        onSaved={reload}
      />

      <BillForm
        open={Boolean(duplicating)}
        onOpenChange={(value) => {
          if (!value) setDuplicating(null);
        }}
        copyOf={duplicating}
        categories={categories}
        lists={lists}
        listId={scopedListId}
        onSaved={reload}
      />

      <BillForm
        open={Boolean(editingBill)}
        onOpenChange={(value) => {
          if (!value) setEditingBill(null);
        }}
        initial={editingBill}
        categories={categories}
        lists={lists}
        onSaved={onBillEdited}
      />

      <PayListDialog
        open={listDialogOpen}
        onOpenChange={setListDialogOpen}
        list={null}
        adoptUnfiled={!activeLists.length}
        onSaved={reload}
      />

      <PayListDialog
        open={Boolean(editingList)}
        onOpenChange={(value) => {
          if (!value) setEditingList(null);
        }}
        list={editingList}
        onSaved={reload}
      />

      <MoveToListDialog
        open={Boolean(movingBill)}
        onOpenChange={(value) => {
          if (!value) setMovingBill(null);
        }}
        bill={movingBill}
        lists={activeLists}
        onMoved={reload}
      />

      <AlertDialog
        open={Boolean(deletingBill)}
        onOpenChange={(value) => {
          if (!value) setDeletingBill(null);
        }}
      >
        <AlertDialogContent className="rounded-[22px] sm:max-w-[400px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-[20px] font-normal">
              {removeFromListOnly ? "Remove from this list?" : "Delete this bill?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[13px]">
              {removeFromListOnly
                ? `“${deletingBill?.title}” leaves ${activeList?.name || "this list"} and stays in All bills. Nothing in your other lists changes.`
                : `“${deletingBill?.title}” is removed from every list, with its payments and receipt. You can undo it right after.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={removeBill}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeFromListOnly ? "Remove" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BreakdownDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        items={withRemaining(selectedBills)}
        currency={prefs.currency}
        defaultTitle={scope === "period" ? period.label : "Selected bills"}
        userName={user?.full_name || ""}
      />
    </div>
  );
}