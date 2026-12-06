import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ReceiptImage } from "@/components/ReceiptImage";
import { CalcAmountInput } from "@/components/CalcAmountInput";
import { toISO } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";
import { RECURRENCES } from "@/lib/recurrence";

const REMINDER_OPTIONS = [
  { value: "0", label: "On the due date" },
  { value: "1", label: "1 day before" },
  { value: "2", label: "2 days before" },
  { value: "3", label: "3 days before" },
  { value: "7", label: "1 week before" },
];

// New bills default to the last day of the current month.
function endOfMonthISO() {
  const now = new Date();
  return toISO(new Date(now.getFullYear(), now.getMonth() + 1, 0));
}

function emptyForm() {
  return {
    title: "",
    amount: 0,
    category: "",
    due_date: endOfMonthISO(),
    reminder_days: "3",
    recurrence: "once",
    notes: "",
    receipt_uri: "",
    list_id: "",
  };
}

export function BillForm({ open, onOpenChange, initial, copyOf, categories, lists = [], listId, onSaved }) {
  const { user } = useAuth();
  const currency = user?.currency || "PHP";
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setError("");
    const source = initial || copyOf;
    if (source) {
      setForm({
        title: source.title || "",
        amount: Number(source.amount) || 0,
        category: source.category || categories[0]?.name || "",
        due_date: source.due_date || endOfMonthISO(),
        reminder_days: String(source.reminder_days ?? 3),
        recurrence: source.recurrence || "once",
        notes: source.notes || "",
        // A copy starts without the original's receipt or payments.
        receipt_uri: copyOf ? "" : source.receipt_uri || "",
        list_id: source.list_id || listId || "",
      });
    } else {
      setForm({ ...emptyForm(), category: categories[0]?.name || "", list_id: listId || lists[0]?.id || "" });
    }
  }, [open, initial, copyOf, categories, listId]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target?.value ?? e }));

  const handleFile = async (file) => {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const res = await base44.integrations.Core.UploadPrivateFile({ file });
      setForm((f) => ({ ...f, receipt_uri: res.file_uri }));
    } catch {
      setError("Couldn't upload that photo. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Give this bill a name.");
      return;
    }
    const amount = Number(form.amount);
    if (!amount || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }

    setSaving(true);
    setError("");
    const payload = {
      title: form.title.trim(),
      amount,
      category: form.category,
      due_date: form.due_date,
      reminder_days: Number(form.reminder_days) || 0,
      recurrence: form.recurrence,
      notes: form.notes.trim(),
      receipt_uri: form.receipt_uri || "",
      household_id: initial?.household_id || copyOf?.household_id || user?.household_id || user?.id || "",
      list_id: form.list_id || "",
    };

    // A bill that already has payments keeps a status that matches what is left.
    const alreadyPaid = Number(initial?.paid_amount) || 0;
    if (initial?.id && alreadyPaid > 0) {
      payload.status = alreadyPaid >= amount - 0.005 ? "paid" : "partial";
      payload.paid_date = alreadyPaid >= amount - 0.005 ? initial.paid_date || toISO(new Date()) : "";
    }

    try {
      const saved = initial?.id
        ? await base44.entities.Bill.update(initial.id, payload)
        : await base44.entities.Bill.create({ ...payload, status: "unpaid" });
      await onSaved?.(saved);
      onOpenChange(false);
    } catch {
      setError("Couldn't save this bill. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-[24px] border-border/70 p-0 sm:max-w-[440px]">
        <form onSubmit={submit} className="p-5">
          <DialogHeader className="mb-4 text-left">
            <DialogTitle className="font-heading text-[22px] font-normal tracking-[-0.01em]">
              {copyOf ? "Duplicate bill" : initial ? "Edit bill" : "New bill"}
            </DialogTitle>
            <DialogDescription className="text-[12.5px] text-muted-foreground">
              {copyOf
                ? "A copy of this bill, ready for another payday."
                : initial
                  ? "Update the details of this bill."
                  : "Add a bill or an amount you want to set aside."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div>
              <Label htmlFor="bill-title" className="text-[12px] text-muted-foreground">What is it for?</Label>
              <Input
                id="bill-title"
                value={form.title}
                onChange={set("title")}
                placeholder="Rent, groceries, savings…"
                className="mt-1.5 h-11 rounded-xl"
              />
            </div>

            <div>
              <Label htmlFor="bill-amount" className="text-[12px] text-muted-foreground">Amount</Label>
              <CalcAmountInput
                id="bill-amount"
                value={form.amount}
                onChange={(v) => setForm((f) => ({ ...f, amount: v }))}
                currency={currency}
                className="mt-1.5"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <Label htmlFor="bill-due" className="text-[12px] text-muted-foreground">Due date</Label>
                <Input
                  id="bill-due"
                  type="date"
                  value={form.due_date}
                  onChange={set("due_date")}
                  className="mt-1.5 h-11 w-full min-w-0 rounded-xl"
                />
              </div>
              <div className="min-w-0">
                <Label className="text-[12px] text-muted-foreground">Repeats</Label>
                <Select value={form.recurrence} onValueChange={(v) => setForm((f) => ({ ...f, recurrence: v }))}>
                  <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RECURRENCES.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {form.recurrence !== "once" ? (
              <p className="-mt-1 text-[11px] leading-relaxed text-muted-foreground">
                The next one is added automatically when you mark this paid.
              </p>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="min-w-0">
                <Label className="text-[12px] text-muted-foreground">Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                  <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                    <SelectValue placeholder="Pick one" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id || cat.name} value={cat.name}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="min-w-0">
                <Label className="text-[12px] text-muted-foreground">Remind me</Label>
                <Select
                  value={form.reminder_days}
                  onValueChange={(v) => setForm((f) => ({ ...f, reminder_days: v }))}
                >
                  <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {REMINDER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {lists.length ? (
              <div>
                <Label className="text-[12px] text-muted-foreground">List</Label>
                <Select
                  value={form.list_id || "none"}
                  onValueChange={(v) => setForm((f) => ({ ...f, list_id: v === "none" ? "" : v }))}
                >
                  <SelectTrigger className="mt-1.5 h-11 rounded-xl">
                    <SelectValue placeholder="No list" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No list</SelectItem>
                    {lists.map((list) => (
                      <SelectItem key={list.id} value={list.id}>
                        {list.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div>
              <Label className="text-[12px] text-muted-foreground">Receipt</Label>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
              {form.receipt_uri ? (
                <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-border/80 bg-secondary/40 p-2">
                  <ReceiptImage fileUri={form.receipt_uri} className="h-14 w-14 rounded-lg object-cover" />
                  <span className="flex-1 text-[12px] text-muted-foreground">Receipt attached</span>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, receipt_uri: "" }))}
                    className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                    aria-label="Remove receipt"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="mt-1.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/30 text-[12.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  {uploading ? "Uploading…" : "Attach a photo"}
                </button>
              )}
            </div>

            <div>
              <Label htmlFor="bill-notes" className="text-[12px] text-muted-foreground">Notes</Label>
              <Textarea
                id="bill-notes"
                value={form.notes}
                onChange={set("notes")}
                placeholder="Optional"
                rows={2}
                className="mt-1.5 rounded-xl"
              />
            </div>

            {error && <p className="text-[12px] text-destructive">{error}</p>}
          </div>

          <button
            type="submit"
            disabled={saving || uploading}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[13.5px] font-medium text-primary-foreground transition-opacity disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {copyOf ? "Add copy" : initial ? "Save changes" : "Add bill"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}