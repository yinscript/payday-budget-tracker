import { formatMoney } from "@/lib/format";
import { BillRow } from "@/components/BillRow";

/** Compact groups of unpaid bills, each with a small header and subtotal. */
export function BillGroups({
  groups,
  categories,
  currency,
  onTogglePaid,
  onEdit,
  onMove,
  onDuplicate,
  onDelete,
  selectable,
  selected,
  onToggleSelect,
}) {
  return (
    <div className="space-y-2.5">
      {groups.map((group) => (
        <section key={group.key} className="overflow-hidden rounded-[14px] border border-border/70 bg-card">
          <div className="flex items-baseline justify-between gap-2 bg-secondary/40 px-3.5 py-1.5">
            <h3 className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {group.label}
            </h3>
            <span className="shrink-0 text-[11px] text-muted-foreground tnum">
              {group.items.length} · {formatMoney(group.total, currency)}
            </span>
          </div>
          <ul className="divide-y divide-border/60">
            {group.items.map((bill) => (
              <BillRow
                key={bill.id}
                bill={bill}
                category={categories.find((cat) => cat.name === bill.category)}
                currency={currency}
                onTogglePaid={onTogglePaid}
                onEdit={onEdit}
                onMove={onMove}
                onDuplicate={onDuplicate}
                onDelete={onDelete}
                selectable={selectable}
                selected={selected.includes(bill.id)}
                onToggleSelect={onToggleSelect}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}