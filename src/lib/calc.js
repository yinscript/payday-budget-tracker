// Tiny arithmetic parser for the amount fields: "1,200 + 350*2" → 1900.
// Hand-written recursive descent, no eval, and nothing but numbers and operators.

export function normalizeExpression(input) {
  return String(input ?? "")
    .replace(/[×xX]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/[−–—]/g, "-")
    .replace(/,/g, "")
    .replace(/\s+/g, "");
}

export function evaluateExpression(input) {
  const expr = normalizeExpression(input);
  if (!expr) return null;
  if (!/^[0-9.+\-*/()]+$/.test(expr)) return null;

  let index = 0;
  const peek = () => expr[index];

  const number = () => {
    const start = index;
    while (index < expr.length && /[0-9.]/.test(expr[index])) index += 1;
    if (start === index) return null;
    const value = Number(expr.slice(start, index));
    return Number.isFinite(value) ? value : null;
  };

  const factor = () => {
    if (peek() === "-") {
      index += 1;
      const value = factor();
      return value === null ? null : -value;
    }
    if (peek() === "(") {
      index += 1;
      const value = expression();
      if (value === null || peek() !== ")") return null;
      index += 1;
      return value;
    }
    return number();
  };

  const term = () => {
    let value = factor();
    if (value === null) return null;
    while (peek() === "*" || peek() === "/") {
      const op = expr[index];
      index += 1;
      const right = factor();
      if (right === null) return null;
      value = op === "*" ? value * right : value / right;
    }
    return value;
  };

  function expression() {
    let value = term();
    if (value === null) return null;
    while (peek() === "+" || peek() === "-") {
      const op = expr[index];
      index += 1;
      const right = term();
      if (right === null) return null;
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }

  const result = expression();
  if (result === null || index !== expr.length || !Number.isFinite(result)) return null;
  return Math.round(result * 100) / 100;
}

// While someone is still typing ("1200+"), the last complete number is the answer.
export function evaluatePartial(input) {
  const expr = normalizeExpression(input);
  if (!expr) return null;
  let trimmed = expr;
  while (trimmed && /[+\-*/(]$/.test(trimmed)) trimmed = trimmed.slice(0, -1);
  return trimmed && trimmed !== expr ? evaluateExpression(trimmed) : null;
}

export function resolveAmount(input) {
  const value = evaluateExpression(input);
  return value !== null ? value : evaluatePartial(input);
}