import { CheckCheck, Download, Loader2, X } from "lucide-react";
import { formatMoney } from "@/lib/format";

/** Floating bar for the selected bills: mark them paid or export them. */
export function BulkBar({ count, total, currency, busy, markLabel = "Mark paid", onMarkPaid, onImage, onCancel, onSelectAll }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[76px] z-30">
      <div className="mx-auto w-full max-w-[560px] px-5 md:max-w-[640px]">
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-border bg-card px-2 py-1.5 shadow-[0_18px_34px_-22px_rgba(22,48,42,0.55)]">
          <button
            type="button"
            onClick={onSelectAll}
            className="shrink-0 rounded-full px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            All
          </button>
          <span className="flex-1 truncate text-[11.5px] tnum text-muted-foreground">
            {count} selected · <span className="font-medium text-foreground">{formatMoney(total, currency)}</span>
          </span>
          <button
            type="button"
            onClick={onMarkPaid}
            disabled={!count || busy}
            className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11.5px] font-medium text-primary-foreground disabled:opacity-50"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" strokeWidth={2.4} />}
            {markLabel}
          </button>
          <button
            type="button"
            onClick={onImage}
            disabled={!count}
            aria-label="Create breakdown image"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel selection"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}