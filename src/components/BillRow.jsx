import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, Copy, FolderInput, Pencil, Repeat, Trash2 } from "lucide-react";
import { formatMoney, formatDate, dueLabel, daysUntil } from "@/lib/format";
import { paletteOf } from "@/lib/categories";
import { isRecurring } from "@/lib/recurrence";
import { paidOf, remainingOf, paymentState, progressOf } from "@/lib/payments";

const ACTION_WIDTH = 46;

/**
 * One compact line in a grouped bill list. Swiping it sideways tucks edit,
 * duplicate and delete behind the row so the list stays quiet.
 */
export function BillRow({
  bill,
  category,
  currency,
  onTogglePaid,
  onEdit,
  onMove,
  onDuplicate,
  onDelete,
  selectable = false,
  selected = false,
  onToggleSelect,
}) {
  const state = paymentState(bill);
  const paid = state === "paid";
  const partial = state === "partial";
  const paidAmount = paidOf(bill);
  const left = remainingOf(bill);
  const days = daysUntil(bill.due_date);
  const overdue = !paid && days !== null && days < 0;
  const recurring = isRecurring(bill);
  const isSave = category?.kind === "save";
  const palette = paletteOf(category?.color);

  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const swallow = useRef(false);

  const actions = [
    onEdit ? { key: "edit", label: `Edit ${bill.title}`, Icon: Pencil, run: onEdit } : null,
    onMove ? { key: "move", label: `Move ${bill.title} to another list`, Icon: FolderInput, run: onMove } : null,
    onDuplicate ? { key: "copy", label: `Duplicate ${bill.title}`, Icon: Copy, run: onDuplicate } : null,
    onDelete ? { key: "delete", label: `Delete ${bill.title}`, Icon: Trash2, run: onDelete, destructive: true } : null,
  ].filter(Boolean);
  const reveal = actions.length * ACTION_WIDTH;

  const body = (
    <>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-[14px] font-medium leading-tight ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
          {bill.title}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: palette.hex }} />
          <span className="truncate">{bill.category || "Uncategorised"}</span>
          <span className="opacity-40">·</span>
          <span className={`truncate ${overdue ? "text-destructive" : ""}`}>
            {paid
              ? `${isSave ? "Saved" : "Paid"} ${formatDate(bill.paid_date) !== "No date" ? formatDate(bill.paid_date) : ""}`.trim()
              : dueLabel(bill.due_date)}
          </span>
          {recurring ? <Repeat className="h-3 w-3 shrink-0 opacity-70" strokeWidth={2.2} /> : null}
        </div>
        {partial ? (
          <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-primary" style={{ width: `${progressOf(bill)}%` }} />
          </div>
        ) : null}
      </div>
      <div className="shrink-0 text-right">
        <p className={`text-[14px] font-medium tnum ${paid ? "text-muted-foreground line-through" : "text-foreground"}`}>
          {formatMoney(paid ? bill.amount : left, currency)}
        </p>
        {partial ? (
          <p className="mt-0.5 text-[10.5px] text-muted-foreground tnum">{formatMoney(paidAmount, currency)} paid</p>
        ) : null}
      </div>
    </>
  );

  if (selectable) {
    return (
      <li className={selected ? "bg-primary/[0.04]" : undefined}>
        <button
          type="button"
          onClick={() => onToggleSelect?.(bill)}
          aria-pressed={selected}
          className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-secondary/40"
        >
          <span
            className={`grid h-[20px] w-[20px] shrink-0 place-items-center rounded-full border transition-colors ${
              selected ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"
            }`}
          >
            <Check className={`h-3 w-3 transition-opacity ${selected ? "opacity-100" : "opacity-0"}`} strokeWidth={3} />
          </span>
          {body}
        </button>
      </li>
    );
  }

  const startDrag = (e) => {
    if (!actions.length) return;
    drag.current = { x: e.clientX, base: offset, moved: 0 };
    setDragging(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const moveDrag = (e) => {
    if (!drag.current) return;
    const delta = e.clientX - drag.current.x;
    if (Math.abs(delta) > drag.current.moved) drag.current.moved = Math.abs(delta);
    setOffset(Math.max(-reveal, Math.min(0, drag.current.base + delta)));
  };

  const endDrag = () => {
    if (!drag.current) return;
    const moved = drag.current.moved;
    drag.current = null;
    setDragging(false);
    setOffset((value) => (value < -reveal / 2 ? -reveal : 0));
    if (moved > 8) {
      // The drag must not also open the bill.
      swallow.current = true;
      window.setTimeout(() => {
        swallow.current = false;
      }, 400);
    }
  };

  return (
    <li className="relative overflow-hidden">
      {actions.length ? (
        <div className="absolute inset-y-0 right-0 flex">
          {actions.map(({ key, label, Icon, run, destructive }) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              onClick={() => {
                setOffset(0);
                run(bill);
              }}
              style={{ width: ACTION_WIDTH }}
              className={`grid place-items-center transition-colors ${
                destructive
                  ? "bg-destructive text-destructive-foreground"
                  : "bg-secondary text-foreground hover:bg-secondary/70"
              }`}
            >
              <Icon className="h-[15px] w-[15px]" strokeWidth={1.9} />
            </button>
          ))}
        </div>
      ) : null}

      <div
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={(e) => {
          if (!swallow.current) return;
          e.preventDefault();
          e.stopPropagation();
          swallow.current = false;
        }}
        style={{ transform: `translate3d(${offset}px, 0, 0)` }}
        className={`relative touch-pan-y select-none bg-card ${dragging ? "" : "transition-transform duration-200"}`}
      >
        <Link
          to="/bills/$billId"
          params={{ billId: bill.id }}
          draggable={false}
          className="absolute inset-0 z-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          aria-label={`Open ${bill.title}`}
        />
        <div className="pointer-events-none relative z-[1] flex items-center gap-2.5 px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => onTogglePaid?.(bill)}
            aria-label={paid ? `Mark ${bill.title} as unpaid` : `Mark ${bill.title} as ${isSave ? "saved" : "paid"}`}
            className={`pointer-events-auto grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border transition-all ${
              paid
                ? "border-primary bg-primary text-primary-foreground"
                : partial
                  ? "border-primary bg-background hover:bg-primary/10"
                  : "border-border bg-background hover:border-primary/60"
            }`}
          >
            {paid ? (
              <Check className="h-3 w-3" strokeWidth={3} />
            ) : partial ? (
              <span className="h-[8px] w-[8px] rounded-full bg-primary" />
            ) : null}
          </button>
          {body}
        </div>
        {offset !== 0 ? (
          <button
            type="button"
            aria-label="Close bill actions"
            onClick={() => setOffset(0)}
            className="absolute inset-0 z-[2] cursor-default"
          />
        ) : null}
      </div>
    </li>
  );
}