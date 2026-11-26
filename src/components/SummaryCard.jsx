import { formatMoney } from "@/lib/format";

export function SummaryCard({ periodLabel, total, paid, toPay, toKeep, currency, count }) {
  const remaining = Math.max(total - paid, 0);
  const pct = total > 0 ? Math.round((paid / total) * 100) : 0;

  return (
    <div className="relative overflow-hidden rounded-[26px] bg-[#16302A] p-5 text-[#F6F2E9] shadow-[0_24px_50px_-34px_rgba(22,48,42,0.95)]">
      <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-[#2F6B54] opacity-45 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 h-48 w-48 rounded-full bg-[#C86B4E] opacity-25 blur-3xl" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#C9D6CE]">This payday</p>
          <p className="mt-1 text-[13px] text-[#DCE5DF]">{periodLabel}</p>
        </div>
        <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-[#E7EDE8]">
          {count} {count === 1 ? "bill" : "bills"}
        </span>
      </div>

      <div className="relative mt-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#A9BDB2]">Still to pay</p>
        <p className="mt-1 font-heading text-[38px] leading-none tnum">{formatMoney(remaining, currency)}</p>
      </div>

      <div className="relative mt-5">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D98B6A] to-[#F0DDBE] transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] text-[#B9C9BF]">
          <span>{formatMoney(paid, currency)} settled</span>
          <span>{pct}%</span>
        </div>
      </div>

      <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#A9BDB2]">To pay</p>
          <p className="mt-1 text-[15px] font-medium tnum">{formatMoney(toPay, currency)}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#A9BDB2]">To keep</p>
          <p className="mt-1 text-[15px] font-medium tnum">{formatMoney(toKeep, currency)}</p>
        </div>
      </div>
    </div>
  );
}