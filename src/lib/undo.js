import { toast } from "sonner";

const SKIP = new Set(["id", "created_date", "updated_date", "created_by_id"]);

/** A record's own fields, ready to be written back or used to re-create it. */
export function snapshot(record) {
  const fields = {};
  Object.entries(record || {}).forEach(([key, value]) => {
    if (!SKIP.has(key)) fields[key] = value;
  });
  return fields;
}

/** A toast that keeps the change you just made reversible. */
export function undoable(message, undo) {
  toast(message, {
    duration: 9000,
    action: {
      label: "Undo",
      onClick: async () => {
        try {
          await undo();
          toast.success("Undone");
        } catch {
          toast.error("Couldn't undo that.");
        }
      },
    },
  });
}