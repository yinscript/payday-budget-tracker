import { formatDate, formatMoney } from "@/lib/format";

// The exported image has a fixed look of its own, so it uses literal colors and
// fonts instead of app tokens: what is captured must not depend on page styles.
const CREAM = "#FBF7EF";
const INK = "#1B2E28";
const MUTED = "#6E7A72";
const LINE = "#E4D9C6";
const GREEN = "#2F6B54";
const DARK = "#16302A";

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

  return (
    <div
      style={{
        width: "100%",
        boxSizing: "border-box",
        background: CREAM,
        border: `1px solid ${LINE}`,
        borderRadius: 26,
        padding: "30px 26px 24px",
        color: INK,
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 16 }}>
        <div style={{ minWidth: 0 }}>
          <p
            style={{
              margin: 0,
              fontSize: 10,
              fontWeight: 600,
              letterSpacing: "0.26em",
              textTransform: "uppercase",
              color: GREEN,
            }}
          >
            Payment breakdown
          </p>
          <p style={{ margin: "9px 0 0", fontFamily: "'Fraunces', Georgia, serif", fontSize: 22, lineHeight: 1.15 }}>
            {title || "Selected expenses"}
          </p>
          {rangeLabel ? <p style={{ margin: "5px 0 0", fontSize: 11.5, color: MUTED }}>{rangeLabel}</p> : null}
          {userName ? <p style={{ margin: "3px 0 0", fontSize: 11.5, color: MUTED }}>{userName}</p> : null}
        </div>
        <p style={{ margin: 0, fontSize: 10.5, color: MUTED, whiteSpace: "nowrap" }}>{todayLabel}</p>
      </div>

      <div style={{ marginTop: 18 }}>
        {items.map((item, index) => {
          const meta = [
            showCategory ? item.category || "Uncategorised" : null,
            showDueDate ? formatDate(item.due_date) : null,
          ].filter(Boolean);

          return (
            <div
              key={item.id || index}
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 18,
                padding: "11px 0",
                borderTop: index === 0 ? "none" : `1px dashed ${LINE}`,
              }}
            >
              <div style={{ minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 13.5, fontWeight: 500, lineHeight: 1.3 }}>{item.title}</p>
                {meta.length ? (
                  <p style={{ margin: "3px 0 0", fontSize: 10.5, color: MUTED }}>{meta.join(" · ")}</p>
                ) : null}
              </div>
              <p style={{ margin: 0, fontSize: 13.5, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                {formatMoney(item.amount, currency)}
              </p>
            </div>
          );
        })}
      </div>

      {showTotal ? (
        <div
          style={{
            marginTop: 14,
            background: DARK,
            borderRadius: 16,
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <p style={{ margin: 0, fontSize: 10, letterSpacing: "0.2em", textTransform: "uppercase", color: "#A9BDB2" }}>
              Total
            </p>
            {showCount ? (
              <p style={{ margin: "4px 0 0", fontSize: 11, color: "#C9D6CE" }}>
                {items.length} {items.length === 1 ? "expense" : "expenses"}
              </p>
            ) : null}
          </div>
          <p
            style={{
              margin: 0,
              fontFamily: "'Fraunces', Georgia, serif",
              fontSize: 27,
              lineHeight: 1,
              color: "#F6F2E9",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatMoney(total, currency)}
          </p>
        </div>
      ) : null}

      <p
        style={{
          margin: "16px 0 0",
          fontSize: 10,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          textAlign: "center",
          color: "#A79C88",
        }}
      >
        PayCycle
      </p>
    </div>
  );
}