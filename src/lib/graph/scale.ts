// How a coordinate grid is scaled to fit a problem.
//
// Every point a student must plot sits exactly on a grid corner, so the
// grid step has to divide every coordinate (25s for 75 and 150, halves for
// 2.5, quarters for 1.25). Among the steps that do, the finest one that
// keeps the axis to about a dozen lines wins, with at most 21 values
// (-10 to 10) on an axis. One extra step past the farthest point leaves a
// little room to spare. 0 is always on the axis, so the axes always show.

export type Axis = {
  min: number; // first grid line
  max: number; // last grid line
  step: number; // distance between grid lines (also where points snap)
  labelStep: number; // which lines get a number
  title?: string; // "potions", "health points"
  letter?: string; // the letter at the end of the axis when it has no title (x if not given)
};

export const MAX_VALUES = 21; // grid lines on one axis (-10 to 10)
const COMFORTABLE = 12;

// Steps a teacher would count by.
const FRIENDLY = [0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000];

const isMultiple = (v: number, s: number) => Math.abs(v / s - Math.round(v / s)) < 1e-9;

function span(values: number[], s: number, firstQuadrant: boolean) {
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const min = firstQuadrant ? 0 : lo < 0 ? lo - s : 0;
  const max = hi > 0 ? hi + s : 0;
  // an axis with nothing on one side still gets a little room there
  return { min: min === max ? -s : min, max: min === max ? s : max };
}

const count = (a: { min: number; max: number }, s: number) => Math.round((a.max - a.min) / s) + 1;

// The labels: every line when there's room, otherwise every 2nd, 5th, ...
// line, and only whole numbers when the grid is in halves or quarters.
export function labelStepFor(min: number, max: number, step: number, maxLabels = 11): number {
  for (const k of [1, 2, 4, 5, 10, 20, 25, 50, 100]) {
    const ls = step * k;
    if (step < 1 && ls < 1) continue;
    if (!FRIENDLY.includes(ls)) continue;
    if ((max - min) / ls + 1 <= maxLabels) return ls;
  }
  return max - min;
}

// null when the points can't share one grid of at most 21 lines.
export function fitAxis(values: number[], opts: { firstQuadrant?: boolean; title?: string; maxValues?: number } = {}): Axis | null {
  const firstQuadrant = !!opts.firstQuadrant;
  const maxValues = opts.maxValues ?? MAX_VALUES;
  if (firstQuadrant && values.some((v) => v < 0)) return null;
  const steps = FRIENDLY.filter((s) => values.every((v) => isMultiple(v, s)));
  if (!steps.length) return null;
  // the coarsest step the points allow (25s for 75 and 150), made finer
  // while the grid would look bare - but never halves for whole numbers
  let best = steps[steps.length - 1];
  if (count(span(values, best, firstQuadrant), best) > maxValues) return null;
  for (let i = steps.length - 2; i >= 0; i--) {
    const s = steps[i];
    if (count(span(values, best, firstQuadrant), best) >= 6) break;
    if (s < 1 && values.every((v) => Number.isInteger(v))) break;
    if (count(span(values, s, firstQuadrant), s) > COMFORTABLE) break;
    best = s;
  }
  const { min, max } = span(values, best, firstQuadrant);
  return { min, max, step: best, labelStep: labelStepFor(min, max, best), title: opts.title };
}

// The everyday coordinate plane, -10 to 10 by 1s, when the points fit on it;
// otherwise a grid fitted to the points.
export function standardAxis(values: number[]): Axis | null {
  if (values.every((v) => Number.isInteger(v) && Math.abs(v) <= 9)) {
    return { min: -10, max: 10, step: 1, labelStep: 2 };
  }
  return fitAxis(values);
}

// Grid lines from min to max (no rounding drift).
export function gridValues(a: Axis): number[] {
  const n = Math.round((a.max - a.min) / a.step);
  return Array.from({ length: n + 1 }, (_, i) => +(a.min + i * a.step).toFixed(6));
}

export const isLabeled = (a: Axis, v: number) => isMultiple(v, a.labelStep);

// 2.5, -0.25, 75 - written with a real minus sign.
export function formatNumber(v: number): string {
  const s = String(+v.toFixed(4));
  return s.startsWith("-") ? `−${s.slice(1)}` : s;
}

// --- how numbers are written -------------------------------------------------

// A problem's numbers that aren't whole are written one way throughout:
// 1.5, 1 1/2 (mixed) or 3/2 (improper). Whole numbers are always plain.
export type NumStyle = "decimal" | "mixed" | "improper";

// v as a fraction n/d in lowest terms (d up to 64), or null
function asFraction(v: number): { n: number; d: number } | null {
  for (let d = 1; d <= 64; d++) {
    const n = Math.round(v * d);
    if (Math.abs(n / d - v) < 1e-9) return { n, d };
  }
  return null;
}

// For KaTeX: "1.5", "1\frac{1}{2}" or "\frac{3}{2}" (with a leading - when negative)
export function numTex(v: number, style: NumStyle = "decimal"): string {
  const f = style === "decimal" ? null : asFraction(v);
  if (!f || f.d === 1) return String(+v.toFixed(4));
  const sign = f.n < 0 ? "-" : "";
  const n = Math.abs(f.n);
  const whole = Math.floor(n / f.d);
  if (style === "mixed" && whole > 0) return `${sign}${whole}\\frac{${n % f.d}}{${f.d}}`;
  return `${sign}\\frac{${n}}{${f.d}}`;
}

// For plain text on the graph: "1.5", "1 1/2" or "3/2", with a real minus sign
export function numText(v: number, style: NumStyle = "decimal"): string {
  const f = style === "decimal" ? null : asFraction(v);
  if (!f || f.d === 1) return formatNumber(v);
  const sign = f.n < 0 ? "−" : "";
  const n = Math.abs(f.n);
  const whole = Math.floor(n / f.d);
  if (style === "mixed") {
    const part = `${n % f.d}/${f.d}`;
    return `${sign}${whole > 0 ? `${whole} ` : ""}${part}`;
  }
  return `${sign}${n}/${f.d}`;
}
