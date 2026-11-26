import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORY_KINDS, PALETTE } from "@/lib/categories";

/** Rename a category, switch it between paying and keeping, or recolor it. */
export function CategoryEditor({ open, onOpenChange, category, onSaved }) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState("pay");
  const [color, setColor] = useState("clay");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !category) return;
    setName(category.name || "");
    setKind(category.kind || "pay");
    setColor(category.color || "clay");
    setError("");
  }, [open, category]);

  const save = async (event) => {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName) {
      setError("Give this category a name.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await base44.entities.Category.update(category.id, { name: nextName, kind, color });
      // Bills store the category by name, so a rename follows them over.
      if (nextName !== category.name) {
        await base44.entities.Bill.updateMany({ category: category.name }, { $set: { category: nextName } });
      }
      await onSaved?.();
      onOpenChange(false);
    } catch {
      setError("Couldn't save this category. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-[22px] border-border/70 p-4 sm:max-w-[400px]">
        <DialogHeader className="text-left">
          <DialogTitle className="font-heading text-[20px] font-normal tracking-[-0.01em]">Edit category</DialogTitle>
          <DialogDescription className="text-[12px] text-muted-foreground">
            Renaming it also updates the bills already in it.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="mt-3 space-y-3">
          <div>
            <Label htmlFor="category-name" className="text-[11px] text-muted-foreground">
              Name
            </Label>
            <Input
              id="category-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Groceries"
              className="mt-1 h-10 rounded-lg text-[13px]"
            />
          </div>

          <div>
            <Label className="text-[11px] text-muted-foreground">Kind</Label>
            <Select value={kind} onValueChange={setKind}>
              <SelectTrigger className="mt-1 h-10 rounded-lg text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_KINDS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-[11px] text-muted-foreground">Colour</Label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {PALETTE.map((swatch) => (
                <button
                  key={swatch.key}
                  type="button"
                  onClick={() => setColor(swatch.key)}
                  aria-label={swatch.key}
                  aria-pressed={color === swatch.key}
                  className={`h-7 w-7 rounded-full transition-transform ${
                    color === swatch.key ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              ))}
            </div>
          </div>

          {error ? <p className="text-[12px] text-destructive">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[13px] font-medium text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save category"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}