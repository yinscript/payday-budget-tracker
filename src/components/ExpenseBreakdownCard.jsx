import { formatDate, formatMoney } from "@/lib/format";

// The exported image has a fixed look of its own, so it uses literal colors and
// fonts instead of app tokens: what is captured must not depend on page styles.
const CREAM = "#FBF7EF";
const INK = "#1B2E28";
const MUTED = "#6E7A72";
const LINE = "#E4D9C6";
const GREEN = "#2F6B54";
const DARK = "#16302A";

export function ExpenseBreakdownCard({ items, currency, periodLabel, userName, todayLabel }) {
  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <div
      style={{
        width: "100%",
        boxSizing: "border-box",
        background: CREAM,
        border: `1px solid ${LINE}`,
        borderRadius: 26,
        padding: "32px 28px 26px",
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
          <p style={{ margin: "10px 0 0", fontFamily: "'Fraunces', Georgia, serif", fontSize: 23, lineHeight: 1.15 }}>
            {periodLabel}
          </p>
          {userName ? <p style={{ margin: "5px 0 0", fontSize: 12, color: MUTED }}>{userName}</p> : null}
        </div>
        <p style={{ margin: 0, fontSize: 11, color: MUTED, whiteSpace: "nowrap" }}>{todayLabel}</p>
      </div>

      <div style={{ marginTop: 20 }}>
        {items.map((item, index) => (
          <div
            key={item.id || index}
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: 18,
              padding: "13px 0",
              borderTop: index === 0 ? "none" : `1px dashed ${LINE}`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 500, lineHeight: 1.3 }}>{item.title}</p>
              <p style={{ margin: "4px 0 0", fontSize: 11, color: MUTED }}>
                {item.category || "Uncategorised"} · {formatDate(item.due_date)}
              </p>
            </div>
            <p style={{ margin: 0, fontSize: 14, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
              {formatMoney(item.amount, currency)}
            </p>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 16,
          background: DARK,
          borderRadius: 18,
          padding: "16px 18px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 10,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: "#A9BDB2",
            }}
          >
            Total
          </p>
          <p style={{ margin: "5px 0 0", fontSize: 11.5, color: "#C9D6CE" }}>
            {items.length} {items.length === 1 ? "expense" : "expenses"}
          </p>
        </div>
        <p
          style={{
            margin: 0,
            fontFamily: "'Fraunces', Georgia, serif",
            fontSize: 29,
            lineHeight: 1,
            color: "#F6F2E9",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatMoney(total, currency)}
        </p>
      </div>

      <p
        style={{
          margin: "18px 0 0",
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