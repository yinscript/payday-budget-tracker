import { useEffect, useState } from "react";
import { Archive, ArchiveRestore, Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toISO } from "@/lib/format";
import { useAuth } from "@/lib/AuthContext";
import { setActiveListId } from "@/lib/activeList";
import { snapshot, undoable } from "@/lib/undo";

export function PayListDialog({ open, onOpenChange, list, adoptUnfiled = false, onSaved }) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [payDate, setPayDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(list?.name || "");
    setPayDate(list?.pay_date || toISO(new Date()));
    setError("");
  }, [open, list]);

  const submit = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give this list a name.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const payload = {
        name: trimmed,
        pay_date: payDate,
        household_id: list?.household_id || user?.household_id || user?.id || "",
      };

      if (list?.id) {
        const previous = snapshot(list);
        await base44.entities.PayList.update(list.id, payload);
        await onSaved?.();
        onOpenChange(false);
        undoable("List updated", async () => {
          await base44.entities.PayList.update(list.id, previous);
          await onSaved?.();
        });
        return;
      }

      const created = await base44.entities.PayList.create(payload);
      setActiveListId(created.id);
      if (adoptUnfiled) {
        // Bills tracked before lists existed move into this first list.
        await base44.entities.Bill.updateMany(
          { list_id: { $exists: false } },
          { $set: { list_id: created.id } },
        ).catch(() => {});
      }

      await onSaved?.();
      onOpenChange(false);
    } catch {
      setError("Couldn't save this list. Try again.");
    } finally {
      setSaving(false);
    }
  };

  // Archiving tucks a finished payroll away without touching its bills.
  const toggleArchive = async () => {
    if (!list?.id) return;
    const next = !list.archived;
    setSaving(true);
    setError("");
    try {
      await base44.entities.PayList.update(list.id, { archived: next });
      if (next) setActiveListId(null);
      await onSaved?.();
      onOpenChange(false);
      undoable(next ? "List archived" : "List restored", async () => {
        await base44.entities.PayList.update(list.id, { archived: !next });
        if (!next) setActiveListId(list.id);
        await onSaved?.();
      });
    } catch {
      setError("Couldn't update this list. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!list?.id) return;
    setSaving(true);
    try {
      const previous = snapshot(list);
      const billIds = (await base44.entities.Bill.filter({ list_id: list.id }, { limit: 500 }).catch(() => null))
        ?.items?.map((bill) => bill.id) || [];

      // The bills stay, they just stop belonging to a list.
      await base44.entities.Bill.updateMany({ list_id: list.id }, { $set: { list_id: "" } }).catch(() => {});
      await base44.entities.PayList.delete(list.id);
      setActiveListId(null);
      await onSaved?.();
      onOpenChange(false);

      undoable("List deleted", async () => {
        const restored = await base44.entities.PayList.create(previous);
        if (billIds.length) {
          await base44.entities.Bill.updateMany(
            { id: { $in: billIds } },
            { $set: { list_id: restored.id } },
          );
        }
        setActiveListId(restored.id);
        await onSaved?.();
      });
    } catch {
      setError("Couldn't delete this list. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-[22px] border-border/70 p-0 sm:max-w-[400px]">
        <form onSubmit={submit} className="p-5">
          <DialogHeader className="mb-4 text-left">
            <DialogTitle className="font-heading text-[21px] font-normal tracking-[-0.01em]">
              {list?.id ? "Edit list" : "New list"}
            </DialogTitle>
            <DialogDescription className="text-[12px] text-muted-foreground">
              Group the bills for one payroll, so the next one can be planned ahead.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div>
              <Label htmlFor="list-name" className="text-[12px] text-muted-foreground">Name</Label>
              <Input
                id="list-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nov 30 payroll"
                className="mt-1.5 h-11 rounded-xl"
                autoFocus
              />
            </div>
            <div>
              <Label htmlFor="list-date" className="text-[12px] text-muted-foreground">Payday</Label>
              <Input
                id="list-date"
                type="date"
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="mt-1.5 h-11 w-full min-w-0 rounded-xl"
              />
            </div>
            {error ? <p className="text-[12px] text-destructive">{error}</p> : null}
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[13px] font-medium text-primary-foreground disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {list?.id ? "Save" : "Create list"}
            </button>
            {list?.id ? (
              <button
                type="button"
                onClick={toggleArchive}
                disabled={saving}
                aria-label={list.archived ? "Restore list" : "Archive list"}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
              >
                {list.archived ? (
                  <ArchiveRestore className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Archive className="h-4 w-4" strokeWidth={1.8} />
                )}
              </button>
            ) : null}
            {list?.id ? (
              <button
                type="button"
                onClick={remove}
                disabled={saving}
                aria-label="Delete list"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:text-destructive disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.8} />
              </button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}