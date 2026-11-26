import { useState } from "react";
import { X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { resolveAmount } from "@/lib/calc";
import { formatMoney } from "@/lib/format";

const OPERATORS = [
  { key: "+", label: "+" },
  { key: "-", label: "−" },
  { key: "*", label: "×" },
  { key: "/", label: "÷" },
];

/**
 * Amount field that also does arithmetic: type "1200+350*2" and the field
 * shows the answer, which is the value the form saves.
 */
export function CalcAmountInput({ id, value, onChange, currency = "PHP", autoFocus = false, className = "" }) {
  const [expr, setExpr] = useState(value ? String(value) : "");
  const result = resolveAmount(expr);
  const hasOperator = /[+\-*/()]/.test(expr);

  const update = (next) => {
    setExpr(next);
    onChange?.(resolveAmount(next) ?? 0);
  };

  const append = (op) => {
    if (!expr) return;
    update(`${expr.replace(/[+\-*/]+$/, "")}${op}`);
  };

  return (
    <div className={className}>
      <div className="relative">
        <Input
          id={id}
          value={expr}
          onChange={(e) => update(e.target.value)}
          inputMode="text"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="0 or 1,200+350"
          className="h-11 rounded-xl pr-9 tnum"
        />
        {expr ? (
          <button
            type="button"
            onClick={() => update("")}
            aria-label="Clear amount"
            className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <p className={`min-w-0 truncate text-[11.5px] tnum ${hasOperator ? "font-medium text-primary" : "text-muted-foreground"}`}>
          {hasOperator ? `= ${formatMoney(result ?? 0, currency)}` : "Add or subtract right here"}
        </p>
        <div className="flex shrink-0 gap-1">
          {OPERATORS.map((op) => (
            <button
              key={op.key}
              type="button"
              onClick={() => append(op.key)}
              aria-label={`Insert ${op.key}`}
              className="grid h-7 w-7 place-items-center rounded-lg border border-border/80 bg-card text-[13px] leading-none text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}