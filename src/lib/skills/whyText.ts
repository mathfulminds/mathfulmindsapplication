// Small helpers for the green Why? text, so every skill words the same
// kind of step the same way.

// A negative number written second in a product or quotient gets
// parentheses: 3 · (-4), 12 ÷ (-4). Works on numbers and on already-written
// text ("-0.6", "$-\dfrac{3}{4}$").
export function par(k: number | string): string {
  const s = String(k);
  if (/^\$-.*\$$/.test(s)) return `$(${s.slice(1, -1)})$`; // keep the parentheses inside the math
  return s.startsWith("-") ? `(${s})` : s;
}

// The term a coefficient sits in: 4 → "4x", -1 → "-x".
export function coefTerm(k: number | string, v: string): string {
  const s = String(k);
  if (s === "1") return v;
  if (s === "-1") return `-${v}`;
  return `${s}${v}`;
}

const term = (k: number, v: string): string => (k === 1 ? v : k === -1 ? `-${v}` : `${k}${v}`);
const parTerm = (k: number, v: string): string => (k < 0 ? `(${term(k, v)})` : term(k, v));

// "2 · 4 = 8, so 2 · 4x = 8x" (just "3 · x = 3x" when there's no number
// to multiply), with a negative second factor in parentheses.
export function productWhy(m: number, n: number, v: string): string {
  const whole = `$${m} \\cdot ${parTerm(n, v)} = ${m * n === 0 ? "0" : term(m * n, v)}$`;
  return Math.abs(n) === 1 ? whole : `$${m} \\cdot ${par(n)} = ${m * n}$, so ${whole}`;
}

// Like terms: "12 - 3 = 9, so 12y - 3y = 9y"; opposites "combine to 0".
export function sumWhy(c1: number, op: "+" | "-", c2: number, v: string): string {
  const r = op === "+" ? c1 + c2 : c1 - c2;
  if (r === 0 && op === "+") return `$${term(c1, v)}$ and $${term(c2, v)}$ are opposites, so they combine to 0.`;
  const whole = `$${term(c1, v)} ${op} ${parTerm(c2, v)} = ${r === 0 ? "0" : term(r, v)}$`;
  return `$${c1} ${op} ${par(c2)} = ${r}$, so ${whole}.`;
}
