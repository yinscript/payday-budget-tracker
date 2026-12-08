import { useState } from "react";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { undoable } from "@/lib/undo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** Pick the payday list a bill should move into. */
export function MoveToListDialog({ open, onOpenChange, bill, lists, onMoved }) {
  const [saving, setSaving] = useState(null);
  const currentId = bill?.list_id || "";

  const move = async (listId) => {
    if (!bill) return;
    setSaving(listId || "none");
    try {
      await base44.entities.Bill.update(bill.id, { list_id: listId });
      onOpenChange(false);
      await onMoved?.();
      const target = lists.find((list) => list.id === listId);
      undoable(target ? `Moved to ${target.name}` : "Moved out of its list", async () => {
        await base44.entities.Bill.update(bill.id, { list_id: currentId });
        await onMoved?.();
      });
    } catch {
      toast.error("Couldn't move this bill.");
    } finally {
      setSaving(null);
    }
  };

  const options = [...lists.map((list) => ({ id: list.id, name: list.name })), { id: "", name: "No list (All bills only)" }];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[22px] sm:max-w-[380px]">
        <DialogHeader>
          <DialogTitle className="font-heading text-[20px] font-normal">Move to list</DialogTitle>
          <DialogDescription className="text-[12.5px]">
            {bill ? `“${bill.title}” leaves its current list and joins the one you pick.` : ""}
          </DialogDescription>
        </DialogHeader>

        {lists.length ? null : (
          <p className="rounded-xl border border-dashed border-border bg-card/50 px-3 py-2.5 text-[12px] text-muted-foreground">
            You have no other lists yet. Create one from the chips on the dashboard.
          </p>
        )}

        <div className="-mx-1 max-h-[52vh] space-y-1 overflow-y-auto px-1">
          {options.map((option) => {
            const active = (option.id || "") === currentId;
            const busy = saving === (option.id || "none");
            return (
              <button
                key={option.id || "none"}
                type="button"
                disabled={active || Boolean(saving)}
                onClick={() => move(option.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-[13px] transition-colors disabled:opacity-60 ${
                  active
                    ? "border-primary/30 bg-primary/5 text-primary"
                    : "border-border bg-card text-foreground hover:bg-secondary/50"
                }`}
              >
                <span className="truncate">{option.name}</span>
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : active ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
                ) : null}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}