import { useEffect, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { Download, Loader2, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ExpenseBreakdownCard } from "@/components/ExpenseBreakdownCard";
import { toISO } from "@/lib/format";

export function BreakdownDialog({ open, onOpenChange, items, currency, periodLabel, userName }) {
  const captureRef = useRef(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [canShare, setCanShare] = useState(false);
  const todayLabel = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const fileName = `payment-breakdown-${toISO(new Date())}.png`;

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  useEffect(() => {
    if (!open) {
      setBusy("");
      setError("");
    }
  }, [open]);

  const buildFile = async () => {
    if (!captureRef.current) throw new Error("Nothing to capture");
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = await html2canvas(captureRef.current, {
      scale: 2,
      backgroundColor: "#FBF7EF",
      useCORS: true,
      logging: false,
    });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("No image");
    return new File([blob], fileName, { type: "image/png" });
  };

  const download = async () => {
    setBusy("download");
    setError("");
    try {
      const file = await buildFile();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      setError("Couldn't create the image. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const share = async () => {
    setBusy("share");
    setError("");
    try {
      const file = await buildFile();
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Payment breakdown" });
      } else {
        await download();
      }
    } catch (err) {
      if (err?.name !== "AbortError") setError("Couldn't share the image. Please try again.");
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-[24px] border-border/70 p-5 sm:max-w-[460px]">
        <DialogHeader className="text-left">
          <DialogTitle className="font-heading text-[22px] font-normal tracking-[-0.01em]">Your breakdown</DialogTitle>
          <DialogDescription className="text-[12.5px] text-muted-foreground">
            This is exactly what gets saved as an image, ready to send.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <ExpenseBreakdownCard
            items={items}
            currency={currency}
            periodLabel={periodLabel}
            userName={userName}
            todayLabel={todayLabel}
          />
        </div>

        {error ? <p className="mt-3 text-[12px] text-destructive">{error}</p> : null}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={download}
            disabled={Boolean(busy) || items.length === 0}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[13px] font-medium text-primary-foreground disabled:opacity-60"
          >
            {busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" strokeWidth={2} />}
            Download image
          </button>
          {canShare ? (
            <button
              type="button"
              onClick={share}
              disabled={Boolean(busy) || items.length === 0}
              aria-label="Share image"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" strokeWidth={1.9} />}
            </button>
          ) : null}
        </div>

        <div aria-hidden="true" className="pointer-events-none fixed -left-[9999px] top-0 w-[720px]">
          <div ref={captureRef}>
            <ExpenseBreakdownCard
              items={items}
              currency={currency}
              periodLabel={periodLabel}
              userName={userName}
              todayLabel={todayLabel}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}