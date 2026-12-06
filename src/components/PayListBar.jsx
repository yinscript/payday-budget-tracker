import { Plus } from "lucide-react";

/** Chips to switch between payday lists, plus a shortcut to start a new one. */
export function PayListBar({ lists, activeId, onSelect, onNew }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => onSelect(null)}
        aria-pressed={!activeId}
        className={`rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
          !activeId
            ? "bg-primary text-primary-foreground"
            : "border border-border bg-card text-muted-foreground hover:text-foreground"
        }`}
      >
        All bills
      </button>

      {lists.map((list) => {
        const active = list.id === activeId;
        return (
          <button
            key={list.id}
            type="button"
            onClick={() => onSelect(list.id)}
            aria-pressed={active}
            className={`max-w-[160px] truncate rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
              active
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {list.name}
          </button>
        );
      })}

      <button
        type="button"
        onClick={onNew}
        className="flex items-center gap-1 rounded-full border border-dashed border-border px-2.5 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
        New list
      </button>
    </div>
  );
}