import { useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BellRing, CheckCircle2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { setBillStatus } from "@/lib/server-fns";
import { useBillsData } from "@/hooks/useBillsData";
import { BillRow } from "@/components/BillRow";
import { daysUntil, formatMoney } from "@/lib/format";

export const Route = createFileRoute("/_authed/reminders")({ component: RemindersPage });

function RemindersPage() {
  const { bills, categories, prefs, loading, reload } = useBillsData();
  const runSetStatus = useServerFn(setBillStatus);

  const sum = (list) => list.reduce((total, b) => total + (Number(b.amount) || 0), 0);

  const groups = useMemo(() => {
    const open = bills.filter((b) => b.status !== "paid" && b.due_date);
    return [
      { key: "overdue", title: "Overdue", tone: "text-destructive", items: open.filter((b) => daysUntil(b.due_date) < 0) },
      {
        key: "soon",
        title: "Next 7 days",
        tone: "text-foreground",
        items: open.filter((b) => {
          const d = daysUntil(b.due_date);
          return d >= 0 && d <= 7;
        }),
      },
      {
        key: "later",
        title: "Coming up",
        tone: "text-foreground",
        items: open.filter((b) => daysUntil(b.due_date) > 7),
      },
    ].filter((g) => g.items.length);
  }, [bills]);

  const togglePaid = async (bill) => {
    await runSetStatus({ data: { id: bill.id, paid: bill.status !== "paid" } });
    await reload();
  };

  const openTotal = sum(bills.filter((b) => b.status !== "paid"));

  return (
    <div className="space-y-6">
      <header className="flex items-start gap-3">
        <Link
          to="/"
          aria-label="Back to bills"
          className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </Link>
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-muted-foreground">Reminders</p>
          <h1 className="mt-1.5 font-heading text-[30px] leading-none tracking-[-0.02em]">Due dates</h1>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {openTotal > 0 ? `${formatMoney(openTotal, prefs.currency)} still open` : "Everything is settled"}
          </p>
        </div>
      </header>

      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[68px] animate-pulse rounded-[18px] border border-border/60 bg-card/70" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-[22px] border border-border/70 bg-card px-6 py-12 text-center">
          <CheckCircle2 className="mx-auto h-9 w-9 text-primary" strokeWidth={1.4} />
          <p className="mt-3 font-heading text-[18px]">All clear</p>
          <p className="mx-auto mt-1.5 max-w-[250px] text-[12.5px] leading-relaxed text-muted-foreground">
            No unpaid bills right now. New ones will show up here as their due date gets close.
          </p>
        </div>
      ) : (
        groups.map((group) => (
          <section key={group.key}>
            <div className="flex items-baseline justify-between">
              <h2 className={`font-heading text-[18px] tracking-[-0.01em] ${group.tone}`}>
                {group.key === "overdue" && <BellRing className="mr-1.5 inline h-4 w-4 -translate-y-px" strokeWidth={2} />}
                {group.title}
              </h2>
              <span className="text-[12px] text-muted-foreground tnum">
                {formatMoney(sum(group.items), prefs.currency)}
              </span>
            </div>
            <div className="mt-2 overflow-hidden rounded-[14px] border border-border/70 bg-card">
              <ul className="divide-y divide-border/60">
                {group.items.map((bill) => (
                  <BillRow
                    key={bill.id}
                    bill={bill}
                    category={categories.find((c) => c.name === bill.category)}
                    currency={prefs.currency}
                    onTogglePaid={togglePaid}
                  />
                ))}
              </ul>
            </div>
          </section>
        ))
      )}
    </div>
  );
}