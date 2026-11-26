import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import html2canvas from "html2canvas";
import { Download, Loader2, Share2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExpenseBreakdownCard } from "@/components/ExpenseBreakdownCard";
import { formatDate, toISO } from "@/lib/format";

const DETAILS = [
  { key: "showCategory", label: "Category" },
  { key: "showDueDate", label: "Due date" },
  { key: "showCount", label: "Count" },
  { key: "showTotal", label: "Total" },
];

export function BreakdownDialog({ open, onOpenChange, items, currency, defaultTitle, userName }) {
  const captureRef = useRef(null);
  const previewRef = useRef(null);
  const [captureWidth, setCaptureWidth] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [title, setTitle] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [details, setDetails] = useState({
    showCategory: true,
    showDueDate: true,
    showCount: true,
    showTotal: true,
  });

  const todayLabel = new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const fileName = `payment-breakdown-${toISO(new Date())}.png`;

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  useEffect(() => {
    if (!open) return;
    const dates = items.map((item) => item.due_date).filter(Boolean).sort();
    setTitle(defaultTitle || "");
    setFrom(dates[0] || "");
    setTo(dates[dates.length - 1] || "");
    setError("");
    setBusy("");
    // Reset only when the dialog opens, so edits survive a re-render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultTitle]);

  // Capture at the preview's own width, so the saved image wraps text exactly
  // like the preview does.
  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const width = previewRef.current?.offsetWidth;
      if (width) setCaptureWidth(width);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);

  const shown = items.filter((item) => {
    if (!item.due_date) return !from && !to;
    if (from && item.due_date < from) return false;
    if (to && item.due_date > to) return false;
    return true;
  });

  const rangeLabel =
    from && to
      ? `${formatDate(from)} – ${formatDate(to)}`
      : from
        ? `From ${formatDate(from)}`
        : to
          ? `Until ${formatDate(to)}`
          : "";

  const cardProps = {
    items: shown,
    currency,
    title,
    rangeLabel,
    userName,
    todayLabel,
    ...details,
  };

  const buildFile = async () => {
    const node = captureRef.current;
    if (!node) throw new Error("Nothing to capture");
    if (document.fonts?.ready) await document.fonts.ready;

    // The capture node sits at the document origin, so the crop is the node
    // itself and the render window is sized to it. Without this the copy is
    // clipped to the viewport and the saved image comes out cut.
    const width = node.offsetWidth;
    const height = node.offsetHeight;
    const canvas = await html2canvas(node, {
      scale: 2,
      backgroundColor: "#FFFFFF",
      useCORS: true,
      logging: false,
      x: 0,
      y: 0,
      width,
      height,
      scrollX: 0,
      scrollY: 0,
      windowWidth: width + 100,
      windowHeight: height + 100,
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
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-[22px] border-border/70 p-4 sm:max-w-[470px]">
        <DialogHeader className="text-left">
          <DialogTitle className="font-heading text-[20px] font-normal tracking-[-0.01em]">Breakdown image</DialogTitle>
          <DialogDescription className="text-[12px] text-muted-foreground">
            Tune it below, then download or share.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3" ref={previewRef}>
          {shown.length ? (
            <ExpenseBreakdownCard {...cardProps} />
          ) : (
            <div className="rounded-[18px] border border-dashed border-border bg-secondary/30 px-5 py-10 text-center text-[12.5px] text-muted-foreground">
              No expenses in this date range. Widen the dates to include some.
            </div>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          <div>
            <Label htmlFor="breakdown-title" className="text-[11px] text-muted-foreground">
              Title
            </Label>
            <Input
              id="breakdown-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Payment breakdown"
              className="mt-1 h-9 rounded-lg text-[13px]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="min-w-0">
              <Label htmlFor="breakdown-from" className="text-[11px] text-muted-foreground">
                From
              </Label>
              <Input
                id="breakdown-from"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="mt-1 h-9 w-full min-w-0 rounded-lg text-[12.5px]"
              />
            </div>
            <div className="min-w-0">
              <Label htmlFor="breakdown-to" className="text-[11px] text-muted-foreground">
                To
              </Label>
              <Input
                id="breakdown-to"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="mt-1 h-9 w-full min-w-0 rounded-lg text-[12.5px]"
              />
            </div>
          </div>

          <div>
            <p className="text-[11px] text-muted-foreground">Show on the image</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {DETAILS.map((detail) => {
                const active = details[detail.key];
                return (
                  <button
                    key={detail.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDetails((current) => ({ ...current, [detail.key]: !current[detail.key] }))}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      active
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {detail.label}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-muted-foreground tnum">
            {shown.length} of {items.length} expenses included
          </p>
        </div>

        {error ? <p className="mt-2 text-[12px] text-destructive">{error}</p> : null}

        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={download}
            disabled={Boolean(busy) || shown.length === 0}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-primary text-[13px] font-medium text-primary-foreground disabled:opacity-60"
          >
            {busy === "download" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" strokeWidth={2} />}
            Download image
          </button>
          {canShare ? (
            <button
              type="button"
              onClick={share}
              disabled={Boolean(busy) || shown.length === 0}
              aria-label="Share image"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-secondary disabled:opacity-60"
            >
              {busy === "share" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Share2 className="h-4 w-4" strokeWidth={1.9} />}
            </button>
          ) : null}
        </div>

      </DialogContent>

      {/* Rendered outside the dialog (and its centring transform) at the
          document origin, so html2canvas captures the whole card. */}
      {open && captureWidth > 0 && typeof document !== "undefined"
        ? createPortal(
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: captureWidth,
                zIndex: -1,
                pointerEvents: "none",
              }}
            >
              <div ref={captureRef}>
                <ExpenseBreakdownCard {...cardProps} />
              </div>
            </div>,
            document.body,
          )
        : null}
    </Dialog>
  );
}