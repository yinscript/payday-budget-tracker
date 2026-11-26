import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { CalcAmountInput } from "@/components/CalcAmountInput";
import { formatMoney, toISO } from "@/lib/format";
import { remainingOf } from "@/lib/payments";

/** Records any amount toward a bill, e.g. half of it this payday. */
export function PaymentPanel({ bill, currency, onRecorded }) {
  const left = remainingOf(bill);
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(toISO(new Date()));
  const [note, setNote] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const quick = (value) => {
    setAmount(Math.round(value * 100) / 100);
    setInputKey((key) => key + 1);
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    const value = Number(amount) || 0;
    if (value <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onRecorded({ amount: value, date, note: note.trim() });
      setAmount(0);
      setNote("");
      setInputKey((key) => key + 1);
    } catch {
      setError("Couldn't record that payment. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-[20px] border border-border/70 bg-card p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Record a payment
        </h2>
        <span className="text-[11px] text-muted-foreground tnum">{formatMoney(left, currency)} left</span>
      </div>

      <form onSubmit={submit} className="mt-2.5 space-y-2.5">
        <CalcAmountInput key={inputKey} value={amount} onChange={setAmount} currency={currency} />

        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => quick(left / 2)}
            className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Half
          </button>
          <button
            type="button"
            onClick={() => quick(left)}
            className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Pay the rest
          </button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="h-9 w-full min-w-0 rounded-lg text-[12px] sm:w-[142px]"
          />
          <Input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Note (optional)"
            maxLength={120}
            className="h-9 w-full min-w-0 rounded-lg text-[12px] sm:flex-1"
          />
        </div>

        {error ? <p className="text-[11.5px] text-destructive">{error}</p> : null}

        <button
          type="submit"
          disabled={busy}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary text-[12.5px] font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />}
          Record payment
        </button>
      </form>
    </section>
  );
}