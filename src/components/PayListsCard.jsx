import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { formatDate } from "@/lib/format";
import { PayListDialog } from "@/components/PayListDialog";

/** Settings section for renaming and removing payday lists. */
export function PayListsCard({ lists, onChanged }) {
  const [editing, setEditing] = useState(null);

  return (
    <section>
      <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Pay lists</h2>
      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
        One list per payroll, so you can prepare the next one before it arrives.
      </p>

      <ul className="mt-2.5 divide-y divide-border/70 overflow-hidden rounded-[18px] border border-border/80 bg-card">
        {lists.map((list) => (
          <li key={list.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 truncate text-[13.5px]">
                {list.name}
                {list.archived ? (
                  <span className="shrink-0 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    Archived
                  </span>
                ) : null}
              </p>
              {list.pay_date ? (
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(list.pay_date, { weekday: "short" })}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setEditing(list)}
              aria-label={`Edit ${list.name}`}
              className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
        {!lists.length ? (
          <li className="px-4 py-3 text-[12px] text-muted-foreground">No lists yet — create one below.</li>
        ) : null}
      </ul>

      <button
        type="button"
        onClick={() => setEditing({})}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-card/60 text-[12.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
      >
        <Plus className="h-4 w-4" strokeWidth={2.2} />
        New list
      </button>

      <PayListDialog
        open={Boolean(editing)}
        onOpenChange={(value) => setEditing(value ? editing : null)}
        list={editing?.id ? editing : null}
        adoptUnfiled={!lists.length}
        onSaved={onChanged}
      />
    </section>
  );
}