import { formatDate, formatMoney } from "@/lib/format";

// The exported image has a fixed look of its own, so it uses literal colors and
// fonts instead of app tokens: what is captured must not depend on page styles.
const PAPER = "#FFFFFF";
const INK = "#1C1C1A";
const MUTED = "#8B8B84";
const LINE = "#ECEAE4";

export function ExpenseBreakdownCard({
  items,
  currency,
  title,
  rangeLabel,
  userName,
  todayLabel,
  showCategory = true,
  showDueDate = true,
  showCount = true,
  showTotal = true,
}) {
  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const meta = [rangeLabel, userName].filter(Boolean).join(" · ");

  return (
    <div
      style={{
        width: "100%",
        boxSizing: "border-box",
        background: PAPER,
        padding: "32px 28px 26px",
        color: INK,
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 16 }}>
        <p style={{ margin: 0, fontSize: 15.5, fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.3 }}>
          {title || "Selected expenses"}
        </p>
        <p style={{ margin: 0, fontSize: 10.5, color: MUTED, whiteSpace: "nowrap" }}>{todayLabel}</p>
      </div>
      {meta ? <p style={{ margin: "5px 0 0", fontSize: 11, color: MUTED }}>{meta}</p> : null}

      <div style={{ marginTop: 18, borderTop: `1px solid ${LINE}` }}>
        {items.map((item, index) => {
          const rowMeta = [
            showCategory ? item.category || "Uncategorised" : null,
            showDueDate ? formatDate(item.due_date) : null,
          ].filter(Boolean);

          return (
            <div
              key={item.id || index}
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "space-between",
                gap: 16,
                padding: "10px 0",
                borderBottom: `1px solid ${LINE}`,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 500, lineHeight: 1.35 }}>{item.title}</p>
                {rowMeta.length ? (
                  <p style={{ margin: "2px 0 0", fontSize: 10.5, color: MUTED }}>{rowMeta.join(" · ")}</p>
                ) : null}
              </div>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatMoney(item.amount, currency)}
              </p>
            </div>
          );
        })}
      </div>

      {showTotal ? (
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 12,
            paddingTop: 14,
          }}
        >
          <p style={{ margin: 0, fontSize: 11.5, color: MUTED }}>
            {showCount ? `Total · ${items.length} ${items.length === 1 ? "expense" : "expenses"}` : "Total"}
          </p>
          <p
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatMoney(total, currency)}
          </p>
        </div>
      ) : null}
    </div>
  );
}