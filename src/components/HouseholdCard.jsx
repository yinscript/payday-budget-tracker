import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2, Users } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { createHousehold, joinHousehold, leaveHousehold } from "@/lib/server-fns";
import { Input } from "@/components/ui/input";

export function HouseholdCard({ onChanged }) {
  const { user, refresh } = useAuth();
  const runCreate = useServerFn(createHousehold);
  const runJoin = useServerFn(joinHousehold);
  const runLeave = useServerFn(leaveHousehold);

  const [household, setHousehold] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("create");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.entities.Household.list({ limit: 5 })
      .then((page) => {
        if (alive) setHousehold(page?.items?.[0] ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const afterJoin = async (result) => {
    setHousehold(result.household);
    await refresh();
    await onChanged?.();
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (mode === "create" && !name.trim()) {
      setError("Give your household a name.");
      return;
    }
    if (mode === "join" && code.trim().length < 4) {
      setError("Enter the code your family shared.");
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === "create"
          ? await runCreate({ data: { name: name.trim() } })
          : await runJoin({ data: { code: code.trim() } });
      if (result?.ok === false) {
        setError(result.error || "That didn't work. Try again.");
      } else {
        await afterJoin(result);
        setName("");
        setCode("");
      }
    } catch {
      setError("That didn't work. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    if (!window.confirm("Leave this household? The bills you added come with you.")) return;
    setBusy(true);
    await runLeave({ data: {} });
    setHousehold(null);
    await refresh();
    await onChanged?.();
    setBusy(false);
  };

  const copyCode = async () => {
    if (!household?.join_code) return;
    await navigator.clipboard.writeText(household.join_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section>
      <h2 className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Family</h2>

      {loading ? (
        <div className="mt-2.5 h-[92px] animate-pulse rounded-[16px] border border-border/70 bg-card/70" />
      ) : household ? (
        <div className="mt-2.5 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" strokeWidth={1.8} />
            <p className="text-[13.5px] font-medium">{household.name}</p>
          </div>
          <p className="mt-1 text-[11.5px] text-muted-foreground">
            {household.members?.length || 1}{" "}
            {household.members?.length === 1 ? "person" : "people"} sharing these bills
          </p>

          <div className="mt-3 rounded-xl border border-dashed border-border bg-secondary/40 px-3 py-2.5">
            <p className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Share this code</p>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="font-heading text-[20px] tracking-[0.16em] tnum">{household.join_code}</p>
              <button
                type="button"
                onClick={copyCode}
                className="flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {copied ? <Check className="h-3 w-3" strokeWidth={2.6} /> : <Copy className="h-3 w-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Your family joins from their own account with this code, then you all see the same bills.
          </p>
          <button
            type="button"
            onClick={leave}
            disabled={busy}
            className="mt-2 text-[11px] font-medium text-muted-foreground underline-offset-2 transition-colors hover:text-destructive hover:underline disabled:opacity-60"
          >
            Leave household
          </button>
        </div>
      ) : (
        <div className="mt-2.5 rounded-[16px] border border-border/80 bg-card px-4 py-3.5">
          <div className="flex rounded-full border border-border/80 bg-secondary/50 p-0.5">
            {[
              { value: "create", label: "Start one" },
              { value: "join", label: "Join one" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setMode(opt.value);
                  setError("");
                }}
                className={`flex-1 rounded-full px-3 py-1.5 text-[11.5px] font-medium transition-colors ${
                  mode === opt.value
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-3 space-y-2">
            {mode === "create" ? (
              <>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Our family budget"
                  className="h-11 rounded-xl"
                />
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  We'll give you a code to share. Everyone who joins sees the same bills.
                </p>
              </>
            ) : (
              <>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="6-letter code"
                  maxLength={6}
                  className="h-11 rounded-xl tracking-[0.18em]"
                />
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Ask whoever set up the household for their code.
                </p>
              </>
            )}

            {error && <p className="text-[12px] text-destructive">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[12.5px] font-medium text-primary-foreground disabled:opacity-60"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Create household" : "Join household"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}