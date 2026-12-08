import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Copy, Loader2, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { base44 } from "@/api/base44Client";
import { addBillPayment, removeBillPayment, setBillStatus } from "@/lib/server-fns";
import { recurrenceLabel } from "@/lib/recurrence";
import { useAuth } from "@/lib/AuthContext";
import { ReceiptImage } from "@/components/ReceiptImage";
import { BillForm } from "@/components/BillForm";
import { PaymentPanel } from "@/components/PaymentPanel";
import { PaymentHistory } from "@/components/PaymentHistory";
import { dueLabel, formatDate, formatMoney, parseDate } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { paidOf, remainingOf, paymentState, progressOf } from "@/lib/payments";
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

export const Route = createFileRoute("/_authed/bills/$billId")({ component: BillDetailPage });

const STATUS_CHIPS = {
  unpaid: { label: "Unpaid", className: "bg-[#F8EEDB] text-[#8A6417]" },
  partial: { label: "Part paid", className: "bg-[#EAF0F6] text-[#41607D]" },
  paid: { label: "Paid", className: "bg-primary/10 text-primary" },
};

function BillDetailPage() {
  const { billId } = Route.useParams();
  const navigate = useNavigate();
  const runSetStatus = useServerFn(setBillStatus);
  const runAddPayment = useServerFn(addBillPayment);
  const runRemovePayment = useServerFn(removeBillPayment);
  const { user } = useAuth();
  const currency = user?.currency || "PHP";

  const [bill, setBill] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [record, catPage] = await Promise.all([
      base44.entities.Bill.get(billId),
      base44.entities.Category.list({ sort: "created_date", limit: 100 }),
    ]);
    setBill(record);
    setCategories(catPage?.items ?? []);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true);
    load()
      .catch(() => {
        if (alive) setMissing(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [billId]);

  const togglePaid = async () => {
    if (!bill) return;
    setBusy(true);
    await runSetStatus({ data: { id: bill.id, paid: bill.status !== "paid" } });
    await load();
    setBusy(false);
  };

  const recordPayment = async (payment) => {
    const result = await runAddPayment({ data: { id: bill.id, ...payment } });
    if (result?.ok === false) throw new Error(result.error || "Couldn't record that payment.");
    toast.success(result?.next ? "Payment recorded · next one added" : "Payment recorded");
    await load();
  };

  const removePayment = async (payment) => {
    await runRemovePayment({ data: { id: bill.id, paymentId: payment.id } });
    toast.success("Payment removed");
    await load();
  };

  const remove = async () => {
    const previous = snapshot(bill);
    await base44.entities.Bill.delete(billId);
    navigate({ to: "/" });
    undoable("Bill deleted", async () => {
      await base44.entities.Bill.create(previous);
    });
  };

  // Saving an edit keeps the old version around so the change can be undone.
  const onBillEdited = async () => {
    const previous = snapshot(bill);
    await load();
    undoable("Bill updated", async () => {
      await base44.entities.Bill.update(billId, previous);
      await load();
    });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-10 animate-pulse rounded-full bg-secondary" />
        <div className="h-40 animate-pulse rounded-[22px] bg-secondary/70" />
      </div>
    );
  }

  if (missing || !bill) {
    return (
      <div className="pt-10 text-center">
        <p className="font-heading text-[20px]">This bill is gone</p>
        <p className="mt-1.5 text-[13px] text-muted-foreground">It may have been deleted.</p>
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          className="mt-5 rounded-full bg-primary px-5 py-2.5 text-[13px] font-medium text-primary-foreground"
        >
          Back to bills
        </button>
      </div>
    );
  }

  const state = paymentState(bill);
  const paid = state === "paid";
  const partial = state === "partial";
  const paidAmount = paidOf(bill);
  const left = remainingOf(bill);
  const isSave = categories.find((c) => c.name === bill.category)?.kind === "save";
  const chip = state === "paid" && isSave ? { ...STATUS_CHIPS.paid, label: "Saved" } : STATUS_CHIPS[state];
  const palette = paletteOf(categories.find((c) => c.name === bill.category)?.color);
  const actionLabel = paid
    ? "Mark as unpaid"
    : isSave
      ? partial
        ? "Mark the rest as saved"
        : "Mark as saved"
      : partial
        ? "Mark remaining as paid"
        : "Mark as paid";

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate({ to: "/" })}
          aria-label="Back to bills"
          className="grid h-10 w-10 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDuplicating(true)}
            aria-label="Duplicate bill"
            className="grid h-10 w-10 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <Copy className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            aria-label="Edit bill"
            className="grid h-10 w-10 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
          >
            <Pencil className="h-4 w-4" strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            aria-label="Delete bill"
            className="grid h-10 w-10 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="rounded-[26px] border border-border/70 bg-card p-6">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: palette.hex }} />
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
            {bill.category || "Uncategorised"}
          </span>
        </div>
        <h1 className="mt-2 font-heading text-[26px] leading-tight tracking-[-0.01em]">{bill.title}</h1>
        <p className="mt-3 font-heading text-[36px] leading-none tnum">{formatMoney(bill.amount, currency)}</p>

        <div className="mt-4 flex items-center gap-2">
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${chip.className}`}>{chip.label}</span>
          <span className="text-[12px] text-muted-foreground">
            {paid
              ? `${isSave ? "Saved" : "Settled"} ${formatDate(bill.paid_date, { year: "numeric" })}`
              : dueLabel(bill.due_date)}
          </span>
        </div>

        {partial ? (
          <div className="mt-4">
            <div className="flex items-baseline justify-between gap-2 text-[11.5px] tnum">
              <span className="text-muted-foreground">{formatMoney(paidAmount, currency)} paid</span>
              <span className="font-medium text-foreground">{formatMoney(left, currency)} left</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-primary" style={{ width: `${progressOf(bill)}%` }} />
            </div>
          </div>
        ) : null}
      </div>

      {paid ? null : <PaymentPanel bill={bill} currency={currency} onRecorded={recordPayment} />}

      <PaymentHistory bill={bill} currency={currency} onRemove={removePayment} />

      <div className="divide-y divide-border/70 overflow-hidden rounded-[22px] border border-border/70 bg-card">
        <Row label="Due date" value={parseDate(bill.due_date) ? formatDate(bill.due_date, { year: "numeric", weekday: "short" }) : "No date"} />
        <Row label="Repeats" value={recurrenceLabel(bill.recurrence)} />
        <Row
          label="Reminder"
          value={
            Number(bill.reminder_days) > 0
              ? `${bill.reminder_days} ${Number(bill.reminder_days) === 1 ? "day" : "days"} before`
              : "On the due date"
          }
        />
        {bill.notes ? <Row label="Notes" value={bill.notes} /> : null}
      </div>

      {bill.receipt_uri ? (
        <div>
          <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Receipt</p>
          <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card p-2">
            <ReceiptImage fileUri={bill.receipt_uri} className="max-h-[420px] w-full rounded-[14px] object-contain" />
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="w-full rounded-[20px] border border-dashed border-border bg-card/50 px-4 py-6 text-[12.5px] text-muted-foreground transition-colors hover:text-foreground"
        >
          No receipt attached — tap to add one
        </button>
      )}

      <button
        type="button"
        onClick={togglePaid}
        disabled={busy}
        className={`flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[13.5px] font-medium transition-opacity disabled:opacity-60 ${
          paid ? "border border-border bg-card text-foreground" : "bg-primary text-primary-foreground"
        }`}
      >
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : paid ? (
          <RotateCcw className="h-4 w-4" strokeWidth={2.2} />
        ) : (
          <Check className="h-4 w-4" strokeWidth={2.6} />
        )}
        {actionLabel}
      </button>

      <BillForm
        open={editing}
        onOpenChange={setEditing}
        initial={bill}
        categories={categories}
        onSaved={onBillEdited}
      />

      <BillForm
        open={duplicating}
        onOpenChange={setDuplicating}
        copyOf={bill}
        categories={categories}
        onSaved={(saved) => {
          if (!saved?.id) return;
          toast.success("Copy added");
          navigate({ to: "/bills/$billId", params: { billId: saved.id } });
        }}
      />

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-[22px] sm:max-w-[400px]">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-[20px] font-normal">Delete this bill?</AlertDialogTitle>
            <AlertDialogDescription className="text-[13px]">
              “{bill.title}” is removed from every list, with its payments and receipt. You can undo it right after.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Keep it</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3.5">
      <span className="text-[12.5px] text-muted-foreground">{label}</span>
      <span className="max-w-[62%] text-right text-[13px]">{value}</span>
    </div>
  );
}