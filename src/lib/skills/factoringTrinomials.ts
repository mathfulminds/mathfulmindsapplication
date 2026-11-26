// Trinomials with a common factor to take out first, in two forms:
//
//   Factoring only (an expression, nothing to solve):
//     4x³ + 14x² + 6x  ->  2x(2x² + 7x + 3)  ->  2x(2x + 1)(x + 3)
//   An equation whose terms all have an x:
//     4x³ + 14x² + 6x = 0  ->  2x(2x² + 7x + 3) = 0
//       ->  2x = 0 or 2x² + 7x + 3 = 0  ->  x = 0, and the two answers of
//           the quadratic
//
// The common factor is a number, a power of x (up to x^98, so the highest
// power in the problem is 100), or both. It is asked for in two questions -
// the number, then the power of x - and then each term is divided by it.
// What's left in the parentheses is ax² + bx + c, factored by the builders
// for x² + bx + c (quadraticsFactoring), slip and slide (quadraticsSlipSlide)
// or the Australian method (quadraticsAustralian).

import type { SolverInstance, SolverStep, GridRow } from "./types";
import { BLANK } from "./isolateVariableCore";
import type { ComparisonSymbol } from "./inequalityCore";
import { REL, withCorrect, dedup } from "./compoundInequalities";
import { buildFactorInstance, factorNumbers, exprLine } from "./quadraticsFactoring";
import { buildSlipInstance, slipNumbers, generateSlipProblem } from "./quadraticsSlipSlide";
import { buildAustralianInstance } from "./quadraticsAustralian";
import type { LeadingMethod, Prelude, QuadInput } from "./quadraticsSetup";
import { buildQuadraticInstance, generateLeadingProblem } from "./quadraticsSetup";

// a·x^(k+2) + b·x^(k+1) + c·x^k   (k = 0: plain ax² + bx + c)
export interface Trinomial {
  a: number;
  b: number;
  c: number;
  k?: number;
}

export const MAX_POWER = 100;
const EQ = "=" as unknown as ComparisonSymbol;
const WIDEST = "@@WIDEST@@";
const $ = (t: string) => `$${t}$`;
const gcd = (m: number, n: number): number => {
  m = Math.abs(m);
  n = Math.abs(n);
  while (n) [m, n] = [n, m % n];
  return m;
};
// x to a power: "", "x", "x^2", "x^{15}"
const pow = (x: string, p: number) => (p === 0 ? "" : p === 1 ? x : p < 10 ? `${x}^${p}` : `${x}^{${p}}`);
// a term without its sign, a coefficient of 1 left off: "x^2", "3x", "6"
const mono = (coef: number, p: number, x: string) => {
  const a = Math.abs(coef);
  return p === 0 ? `${a}` : `${a === 1 ? "" : a}${pow(x, p)}`;
};
// a term with its sign when negative: "-3x", "6"
const term = (coef: number, p: number, x: string) => `${coef < 0 ? "-" : ""}${mono(coef, p, x)}`;
// three terms written out: "4x^3 + 14x^2 + 6x"
const polyTex = (t: Trinomial, x: string) => {
  const k = t.k ?? 0;
  return `${term(t.a, k + 2, x)} ${t.b < 0 ? "-" : "+"} ${mono(t.b, k + 1, x)} ${t.c < 0 ? "-" : "+"} ${mono(t.c, k, x)}`;
};
// ...with the terms not found yet still taking up their room (unseen), so
// nothing moves as each one appears
const partialTex = (t: Trinomial, shown: number, x: string) =>
  [
    [t.a, 2],
    [t.b, 1],
    [t.c, 0],
  ]
    .map(([coef, p], i) => {
      const tex = i === 0 ? term(coef, p, x) : `{{} ${coef < 0 ? "-" : "+"} ${mono(coef, p, x)}}`;
      return i < shown ? tex : `\\textcolor{transparent}{${tex}}`;
    })
    .join("");

// What's left once the greatest common factor - the number g and the power
// x^k - is out.
export function trinomialInner(t: Trinomial): { a: number; b: number; c: number; g: number; k: number } {
  const g = gcd(gcd(t.a, t.b), t.c);
  return { a: t.a / g, b: t.b / g, c: t.c / g, g, k: t.k ?? 0 };
}

// Why this trinomial can't be factored here, or null when it can.
export function trinomialError(t: Trinomial): string | null {
  const { a, b, c } = t;
  const k = t.k ?? 0;
  if (k + 2 > MAX_POWER) return `Powers above ${MAX_POWER} aren't supported here.`;
  if (a < 1) return "Factoring is supported when the first number is positive - try one like 2x² + 7x + 3.";
  if (b === 0 || c === 0) return "Factoring is supported for three terms, like x² + 5x + 6 or 2x² + 7x + 3.";
  const i = trinomialInner(t);
  if (i.a === 1 ? !factorNumbers(i.b, i.c) : !slipNumbers(i)) return "This one doesn't factor with whole numbers.";
  return null;
}

// ---------- how wide a line of math is, roughly ----------
// The two {…} groups right after a "\dfrac" at the start of `tex`, or null.
function fracParts(tex: string): [string, string] | null {
  if (!tex.startsWith("\\dfrac{")) return null;
  const groups: string[] = [];
  let i = "\\dfrac".length;
  while (groups.length < 2 && tex[i] === "{") {
    let depth = 0;
    let j = i;
    for (; j < tex.length; j++) {
      if (tex[j] === "{") depth++;
      else if (tex[j] === "}" && --depth === 0) break;
    }
    groups.push(tex.slice(i + 1, j));
    i = j + 1;
  }
  return groups.length === 2 && i === tex.length ? [groups[0], groups[1]] : null;
}
// What is drawn, counted in rough character widths: commands and braces take
// no room, signs and "=" take a little more than a digit (they're spaced).
function roughWidth(tex: string): number {
  const shown = tex
    .replace(/\\textcolor\{[^{}]*\}/g, "")
    .replace(/\\cdot/g, "·")
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/[{}\s^]/g, "");
  return [...shown].reduce((w, ch) => w + (/[+\-=·]/.test(ch) ? 1.7 : /[()]/.test(ch) ? 0.8 : 1), 0);
}
// A line that is one fraction: its wider part (top or bottom); any other
// line: itself.
function widePart(tex: string): string {
  const parts = fracParts(tex);
  return parts ? (roughWidth(parts[0]) >= roughWidth(parts[1]) ? parts[0] : parts[1]) : tex;
}

// ---------- taking out the common factor ----------
// The questions, the same for an expression and an equation: the number,
// the power of x, then each term divided by the factor. `row(j)` is the line
// "2x(2x² + 7x + 3)" with its first j terms written.
function gcfSteps(t: Trinomial, x: string, row: (shown: number) => GridRow, after: string): { steps: SolverStep[]; gx: string } {
  const { g, k, ...inner } = trinomialInner(t);
  const gx = `${g > 1 ? g : ""}${pow(x, k)}`;
  const steps: SolverStep[] = [];
  if (g > 1) {
    const divisors = [...Array(g).keys()].map((n) => n + 1).filter((d) => d > 1 && d < g && g % d === 0);
    steps.push({
      stepId: "gcf_number",
      // (with a power of x still to find, the line waits for it)
      rowUpdates: k > 0 ? [] : [{ slotId: "setup_gcf", row: row(0) }],
      prompt: `Before factoring, check for a GCF. What is the greatest number that goes into ${t.a}, ${t.b}, and ${t.c}?`,
      choices: withCorrect(`${g}`, dedup(`${g}`, [
        ...(divisors.length ? [{ text: `${divisors[divisors.length - 1]}`, tag: "not_the_greatest" }] : []),
        { text: "1", tag: "missed_the_gcf" },
        { text: `${g * 2}`, tag: "not_a_factor_of_every_term" },
      ], 2)),
      explanationOnCorrect: `${g} is the greatest number that goes into ${t.a}, ${t.b}, and ${t.c}${k > 0 ? "" : ", so it comes out in front"}.`,
    });
  }
  if (k > 0) {
    const powers = [k + 2, k + 1, k].map((p) => $(pow(x, p)));
    steps.push({
      stepId: "gcf_power",
      rowUpdates: [{ slotId: "setup_gcf", row: row(0) }],
      prompt: `${g > 1 ? "Every term also has" : "Before factoring, check for a GCF. Every term has"} ${$(x)} in it. What is the greatest power of ${$(x)} that goes into ${powers[0]}, ${powers[1]}, and ${powers[2]}?`,
      choices: withCorrect($(pow(x, k)), dedup($(pow(x, k)), [
        { text: $(pow(x, k + 2)), tag: "too_big_a_factor" },
        { text: $(pow(x, k + 1)), tag: "too_big_a_factor" },
        ...(k > 1 ? [{ text: $(pow(x, k - 1)), tag: "not_the_greatest" }] : [{ text: "1", tag: "missed_the_x" }]),
      ], 2)),
      explanationOnCorrect: `${$(pow(x, k))} is the lowest power here, so it goes into every term. ${g > 1 ? `The GCF is ${$(gx)}.` : "It comes out in front."}`,
    });
  }
  const parts: [number, number, number][] = [[t.a, 2, inner.a], [t.b, 1, inner.b], [t.c, 0, inner.c]];
  parts.forEach(([coef, p, q], j) => {
    // A term after the first is written with its sign - "+7x", "-3" - the way
    // it goes inside the parentheses, so the student sees the "+" has to be
    // written too.
    const opt = (n: number, pp: number) => $(j === 0 ? term(n, pp, x) : `${n < 0 ? "-" : "+"}${mono(n, pp, x)}`);
    const right = opt(q, p);
    steps.push({
      stepId: j === 0 ? "gcf_divide_term" : `gcf_divide_term_${j + 1}`,
      rowUpdates: [{ slotId: "setup_gcf", row: row(j + 1) }],
      prompt: `What is ${$(`${term(coef, p + k, x)} \\div ${gx}`)}?`,
      choices: withCorrect(right, dedup(right, [
        ...(k > 0 ? [{ text: opt(q, p + k), tag: "kept_the_x" }] : []),
        { text: opt(-q, p), tag: "sign_error" },
        ...(g > 1 ? [{ text: opt(coef * g, p), tag: "multiplied_instead" }] : []),
        ...(g > 1 ? [{ text: opt(coef, p), tag: "divided_only_the_x" }] : []),
        { text: opt(q + 1, p), tag: "arithmetic_slip" },
      ], 2)),
      explanationOnCorrect: `${$(`${term(coef, p + k, x)} \\div ${gx} = ${term(q, p, x)}`)}.${j === parts.length - 1 ? ` ${after}` : ""}`,
    });
  });
  return { steps, gx };
}

// ---------- factoring only ----------
export function buildTrinomialInstance(t: Trinomial, x: string = "x", method: LeadingMethod = "slip"): SolverInstance {
  const err = trinomialError(t);
  if (err) throw new Error(err);
  const { g, k, ...inner } = trinomialInner(t);
  const original = polyTex(t, x);
  const hasGcf = g > 1 || k > 0;

  let prelude: Prelude | undefined;
  let gx = "";
  if (hasGcf) {
    const row = (shown: number) => exprLine(`${gx}(${partialTex(inner, shown, x)})`);
    gx = `${g > 1 ? g : ""}${pow(x, k)}`;
    const made = gcfSteps(t, x, row, `So ${$(original)} is the same as ${$(`${gx}(${polyTex(inner, x)})`)}.`);
    prelude = { initialRow: exprLine(original), steps: made.steps, trinomial: { slotId: "setup_gcf", row: row(3) } };
  }

  // The common factor is written in front of every line of the work that
  // follows, so the last line - boxed - is the whole answer.
  const opts = { factorOnly: true, ...(hasGcf ? { front: gx } : {}) };
  const inst =
    inner.a === 1
      ? buildFactorInstance({ b: inner.b, c: inner.c }, x, prelude, opts)
      : (method === "australian" ? buildAustralianInstance : buildSlipInstance)(inner, x, prelude, opts);
  // (what loads into the typing box when this is picked as an example)
  return { ...inst, exampleLatex: original };
}

// ---------- the equation: every term has an x ----------
// Why this equation can't be done here, or null when it can.
export function polyEquationError(t: Trinomial): string | null {
  const err = trinomialError(t);
  if (err) return err;
  const i = trinomialInner(t);
  const nums = i.a === 1 ? factorNumbers(i.b, i.c) : slipNumbers(i);
  if (nums && nums[0] === nums[1]) return "Two of the answers come out the same here (a perfect square) - that kind isn't supported yet.";
  return null;
}

export function buildPolyEquationInstance(t: Trinomial, x: string = "x", method: LeadingMethod = "slip"): SolverInstance {
  const err = polyEquationError(t);
  if (err) throw new Error(err);
  const { g, k, ...inner } = trinomialInner(t);
  if (k < 1) throw new Error("no x to take out");
  const original = polyTex(t, x);
  const innerTex = polyTex(inner, x);
  const gx = `${g > 1 ? g : ""}${pow(x, k)}`;
  const line = (left: string, extra?: Partial<GridRow>): GridRow => ({ cells: [left, BLANK, REL(EQ), "0", BLANK, BLANK, BLANK, BLANK, BLANK], spanNext: [0], noWidthCols: [0, 3], ...extra });
  // The factor that came out gets its own short equation ("2x = 0", then
  // "x = 0"): written whole, from the left edge of the work, so it stands apart
  // from the quadratic that carries on underneath.
  // (WIDEST stands for an unseen copy of the widest line of the work, filled
  // in once the whole problem is built: the equation is drawn starting at that
  // copy's left end, which is where the widest line starts)
  const leftLine = (eq: string, extra?: Partial<GridRow>): GridRow => ({ cells: [`\\mathrlap{${eq}}${WIDEST}`, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK, BLANK], spanNext: [0], noWidthCols: [0, 3], ...extra });
  const row = (shown: number) => line(`${gx}(${partialTex(inner, shown, x)})`);

  const { steps } = gcfSteps(t, x, row, `So it is ${$(`${gx}(${innerTex}) = 0`)}.`);

  // two things multiply to 0: the factor that came out, and the parentheses
  const both = `${$(`${gx} = 0`)} or ${$(`${innerTex} = 0`)}`;
  steps.push({
    stepId: "factor_zero_product_gcf",
    rowUpdates: [
      { slotId: "gcf_factor", row: leftLine(`${gx} = 0`) },
      // (its answer goes right under it, so that line holds its place here - empty for now)
      { slotId: "gcf_root", row: { cells: Array(9).fill(BLANK) } },
      { slotId: "inner_equation", row: line(innerTex) },
    ],
    prompt: `If two factors multiply to 0, one of them has to be 0. Which two equations does ${$(`${gx}(${innerTex}) = 0`)} make?`,
    choices: withCorrect(both, [
      { text: `${$(`${innerTex} = 0`)} only`, tag: "divides_away_the_x" },
      { text: `${$(`${gx} = 0`)} only`, tag: "forgot_second_factor" },
    ]),
    explanationOnCorrect: `The only way a product is 0 is if one of the factors is 0. So ${both}.`,
  });
  steps.push({
    stepId: "zero_factor_root",
    rowUpdates: [{ slotId: "gcf_root", row: leftLine(`${x} = 0`, { highlight: "success", boxCols: [[0]] }) }],
    prompt: `Start with ${$(`${gx} = 0`)}. What is ${$(x)}?`,
    choices: withCorrect($(`${x} = 0`), dedup($(`${x} = 0`), [
      { text: $(`${x} = 1`), tag: "thinks_one_makes_zero" },
      ...(g > 1 ? [{ text: $(`${x} = ${g}`), tag: "takes_numbers_as_answers" }] : []),
      ...(k > 1 ? [{ text: $(`${x} = ${k}`), tag: "takes_the_power_as_the_answer" }] : []),
      { text: "No solution", tag: "thinks_zero_is_not_an_answer" },
    ], 2)),
    explanationOnCorrect: `Only 0 works: ${$(`${g > 1 ? `${g} \\cdot ` : ""}0${k > 1 ? `^{${k}}` : ""} = 0`)}. That is one answer.`,
  });

  const prelude: Prelude = { initialRow: line(original), steps, trinomial: { slotId: "inner_equation", row: line(innerTex) } };
  const built = inner.a === 1 ? buildFactorInstance({ b: inner.b, c: inner.c }, x, prelude) : (method === "australian" ? buildAustralianInstance : buildSlipInstance)(inner, x, prelude);
  // The widest left side the work will ever show: an unseen copy of it (one
  // line tall, no height of its own) is what the short equations start from.
  const rowsOf = (st: SolverStep) => [...(st.rowUpdatesOnShow ?? []), ...st.rowUpdates].map((u) => u.row as GridRow);
  const lefts = new Set<string>();
  for (const r of [built.initialRow as GridRow, ...built.steps.flatMap(rowsOf)]) {
    // (only the one-equation lines: the two side-by-side equations at the end
    // are narrower, and are written in pieces that aren't plain math)
    if (!r.spanNext?.includes(0)) continue;
    const c = (r.cells?.[0] ?? "").replace(/^[A-Z]+:/, "");
    // eslint-disable-next-line no-control-regex
    if (c && c !== BLANK && !c.includes(WIDEST) && !/[\u0000-\u001f]/.test(c)) lefts.add(c);
  }
  // (a fraction is as wide as the wider of its top and bottom, so that part
  // stands in for it - a single line of math, which takes no extra height)
  const flat = [...lefts].map(widePart);
  const widest = `\\hphantom{${flat.reduce((best, c) => (roughWidth(c) > roughWidth(best) ? c : best), flat[0] ?? "")}}`;
  const fill = (r: GridRow | SolverInstance["initialRow"]) => (Array.isArray((r as GridRow).cells) ? { ...(r as GridRow), cells: (r as GridRow).cells.map((c) => c.split(WIDEST).join(widest)) } : r);
  const inst: SolverInstance = {
    ...built,
    steps: built.steps.map((st) => ({
      ...st,
      rowUpdates: st.rowUpdates.map((u) => ({ ...u, row: fill(u.row) })),
      ...(st.rowUpdatesOnShow ? { rowUpdatesOnShow: st.rowUpdatesOnShow.map((u) => ({ ...u, row: fill(u.row) })) } : {}),
    })),
  };
  return { ...inst, exampleLatex: `${original} = 0` };
}

// ---------- practice problems ----------
// How many x's come out: usually none, sometimes one or two, now and then a
// big power (the highest power in a problem never passes MAX_POWER).
function practicePower(): number {
  const r = Math.random();
  if (r < 0.6) return 0;
  if (r < 0.82) return 1;
  if (r < 0.93) return 2;
  if (r < 0.98) return 3 + Math.floor(Math.random() * 4);
  return 10 + Math.floor(Math.random() * (MAX_POWER - 2 - 10 + 1));
}
// ax² + bx + c with a number in front of x², times a common factor about
// half the time: a number, a power of x, or both.
export function generateTrinomial(): Trinomial {
  for (;;) {
    const p = generateSlipProblem();
    const g = Math.random() < 0.3 ? [2, 3, 4, 5][Math.floor(Math.random() * 4)] : 1;
    if (Math.abs(g * p.b) > 60 || Math.abs(g * p.c) > 60 || g * p.a > 30) continue;
    return { a: g * p.a, b: g * p.b, c: g * p.c, k: practicePower() };
  }
}
export function generateTrinomialInstance(): SolverInstance {
  return buildTrinomialInstance(generateTrinomial());
}
// an equation where every term has an x
export function generatePolyEquation(): Trinomial {
  for (;;) {
    const t = generateTrinomial();
    const withX = { ...t, k: Math.max(1, t.k ?? 0) };
    if (!polyEquationError(withX)) return withX;
  }
}

// The practice page for solving ax² + bx + c = 0: mostly a quadratic, and
// now and then an equation whose terms all have an x.
export type LeadingPractice = { kind: "quad"; q: QuadInput } | { kind: "poly"; t: Trinomial };
export function generateLeadingPractice(): LeadingPractice {
  return Math.random() < 0.2 ? { kind: "poly", t: generatePolyEquation() } : { kind: "quad", q: generateLeadingProblem() };
}
export function buildLeadingPractice(p: LeadingPractice, method: LeadingMethod): SolverInstance {
  return p.kind === "poly" ? buildPolyEquationInstance(p.t, "x", method) : buildQuadraticInstance(p.q, "x", method);
}
